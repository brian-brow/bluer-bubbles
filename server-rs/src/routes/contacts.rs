use std::{collections::HashMap, sync::Arc};

use axum::{Json, extract::State};

use crate::AppState;

pub async fn contacts(State(state): State<AppState>) -> Json<Arc<HashMap<String, String>>> {
    Json(state.contacts)
}
