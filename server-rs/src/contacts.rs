use std::{
    collections::HashMap, path::{Path, PathBuf}, sync::Arc,
};

use axum::{Json, extract::State};

use crate::{AppState, db};

fn find_sources(dir: &Path) -> Vec<PathBuf> {
    let mut paths = Vec::new();

    let Ok(entries) = std::fs::read_dir(dir) else {
        eprintln!("can't read contacts dir {}", dir.display());
        return paths;
    };

    for entry in entries {
        let Ok(entry) = entry else { continue };
        let candidate = entry.path().join("AddressBook-v22.abcddb");
        if candidate.exists() {
            paths.push(candidate);
        }
    }

    paths
}

fn display_name(first: Option<String>, last: Option<String>) -> Option<String> {
    let parts: Vec<String> = [first, last].into_iter().flatten().collect();
    Some(parts.join(" "))
}

fn normalize_phone(raw: &str) -> Option<String> {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    match digits.len() {
        0 => None,
        10 => Some(format!("+1{digits}")),
        11 if digits.starts_with('1') => Some(format!("+{digits}")),
        _ => Some(format!("+{digits}")),
    }
}

pub fn load(dir: &Path) -> HashMap<String, String> {
    let paths = find_sources(dir);
    let mut contacts = HashMap::new();

    for path in paths {
        let conn = match db::open(&path) {
            Ok(conn) => conn,
            Err(e) => {
                eprintln!("can't open contacts db {}: {e:?}", path.display());
                continue;
            }
        };
        let rows = match db::contact_rows(&conn) {
            Ok(rows) => rows,
            Err(e) => {
                eprintln!("can't find rows in {}: {e:?}", path.display());
                continue;
            }
        };

        for row in rows {
            let Some(name) = display_name(row.first, row.last) else {
                continue;
            };
            let key = if row.kind == "phone" {
                normalize_phone(&row.value)
            } else {
                Some(row.value.trim().to_lowercase())
            };
            let Some(key) = key else { continue };
            contacts.insert(key, name);
        }
    }

    contacts
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats() {
        assert_eq!(
            normalize_phone("(561) 555-0100"),
            Some("+15615550100".into())
        );
        assert_eq!(
            normalize_phone("'+15615550101'"),
            Some("+15615550101".into())
        );
        assert_eq!(normalize_phone("abc"), None);
    }
}
