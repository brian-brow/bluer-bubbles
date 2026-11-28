use tokio::process::Command;

const SCRIPT: &str = r#"on run argv
    tell application "Messages" to send (item 2 of argv) to chat id (item 1 of argv)
end run"#;

pub async fn to_chat(guid: &str, text: &str) -> Result<(), String> {
    let output = Command::new("osascript")
        .arg("-e")
        .arg(SCRIPT)
        .arg(guid)
        .arg(text)
        .output()
        .await
        .map_err(|e| format!("could not run osascript: {e}"))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).into_owned())
    }
}
