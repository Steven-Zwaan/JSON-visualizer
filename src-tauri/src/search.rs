use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Mutex;

// ─── Types ───────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexEntry {
    pub key: String,
    pub path: String,
    pub raw_type: String,
    pub formatted_value: String,
    pub path_array: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct PaletteRecord {
    pub idx: usize,
    pub k: String, // lowercased key
    pub p: String, // lowercased path
    pub v: String, // lowercased formatted value
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaletteResult {
    pub key: String,
    pub path: String,
    pub formatted_value: String,
    pub raw_type: String,
    pub path_array: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParseResult {
    pub root_data: Value,
    pub entry_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReindexResult {
    pub entry_count: usize,
}

// ─── Search State ────────────────────────────────────────────────────────────

pub struct SearchState {
    pub root_data: Option<Value>,
    pub entries: Vec<IndexEntry>,
    pub palette_records: Vec<PaletteRecord>,
    pub palette_last_query: String,
    pub palette_last_candidates: Option<Vec<usize>>,
}

impl Default for SearchState {
    fn default() -> Self {
        Self {
            root_data: None,
            entries: Vec::new(),
            palette_records: Vec::new(),
            palette_last_query: String::new(),
            palette_last_candidates: None,
        }
    }
}

pub type SharedSearchState = Mutex<SearchState>;

// ─── Helpers ─────────────────────────────────────────────────────────────────

fn format_value(val: &Value) -> String {
    match val {
        Value::Null => "null".to_string(),
        Value::Bool(b) => b.to_string(),
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.clone(),
        Value::Array(a) => format!("Array[{}]", a.len()),
        Value::Object(o) => format!("Object{{{}}}", o.len()),
    }
}

fn raw_type(val: &Value) -> &'static str {
    match val {
        Value::Null => "null",
        Value::Bool(_) => "boolean",
        Value::Number(_) => "number",
        Value::String(_) => "string",
        Value::Array(_) => "array",
        Value::Object(_) => "object",
    }
}

// ─── Index Building ──────────────────────────────────────────────────────────

pub fn flatten_for_index(data: &Value) -> Vec<IndexEntry> {
    let mut flat = Vec::new();
    // Use an iterative stack to avoid stack overflow on deep structures
    let mut stack: Vec<(Value, Vec<String>)> = vec![(data.clone(), vec![])];

    while let Some((val, path)) = stack.pop() {
        match &val {
            Value::Object(map) => {
                for (k, child) in map {
                    let mut cp = path.clone();
                    cp.push(k.clone());
                    let entry = IndexEntry {
                        key: k.clone(),
                        path: cp.join("."),
                        raw_type: raw_type(child).to_string(),
                        formatted_value: format_value(child),
                        path_array: cp.clone(),
                    };
                    flat.push(entry);
                    if child.is_object() || child.is_array() {
                        stack.push((child.clone(), cp));
                    }
                }
            }
            Value::Array(arr) => {
                for (i, child) in arr.iter().enumerate() {
                    let mut cp = path.clone();
                    cp.push(i.to_string());
                    let entry = IndexEntry {
                        key: i.to_string(),
                        path: cp.join("."),
                        raw_type: raw_type(child).to_string(),
                        formatted_value: format_value(child),
                        path_array: cp.clone(),
                    };
                    flat.push(entry);
                    if child.is_object() || child.is_array() {
                        stack.push((child.clone(), cp));
                    }
                }
            }
            _ => {}
        }
    }
    flat
}

fn build_palette_records(entries: &[IndexEntry]) -> Vec<PaletteRecord> {
    entries
        .iter()
        .enumerate()
        .map(|(idx, e)| PaletteRecord {
            idx,
            k: e.key.to_lowercase(),
            p: e.path.to_lowercase(),
            v: e.formatted_value.to_lowercase(),
        })
        .collect()
}

// ─── Parse + Index ───────────────────────────────────────────────────────────

pub fn parse_and_index(state: &mut SearchState, json_text: &str) -> Result<ParseResult, String> {
    let root: Value = serde_json::from_str(json_text).map_err(|e| format!("Invalid JSON: {}", e))?;
    let entries = flatten_for_index(&root);
    let entry_count = entries.len();
    let palette_records = build_palette_records(&entries);

    state.root_data = Some(root.clone());
    state.entries = entries;
    state.palette_records = palette_records;
    state.palette_last_query.clear();
    state.palette_last_candidates = None;

    Ok(ParseResult {
        root_data: root,
        entry_count,
    })
}

pub fn reindex(state: &mut SearchState, root_data: Value) -> ReindexResult {
    let entries = flatten_for_index(&root_data);
    let entry_count = entries.len();
    let palette_records = build_palette_records(&entries);

    state.root_data = Some(root_data);
    state.entries = entries;
    state.palette_records = palette_records;
    state.palette_last_query.clear();
    state.palette_last_candidates = None;

    ReindexResult { entry_count }
}

// ─── Spotlight Search ────────────────────────────────────────────────────────

pub fn spotlight_search(state: &SearchState, query: &str) -> Vec<String> {
    let term = query.trim().to_lowercase();
    if term.is_empty() {
        return vec![];
    }

    let mut results = Vec::new();
    for entry in &state.entries {
        let k_lower = entry.key.to_lowercase();
        let v_lower = entry.formatted_value.to_lowercase();
        if k_lower.contains(&term) || v_lower.contains(&term) {
            results.push(entry.path_array.join("/"));
            if results.len() >= 400 {
                break;
            }
        }
    }
    results
}

// ─── Palette Search (Fuzzy Scored) ──────────────────────────────────────────

fn fuzzy_subsequence_score(query: &[u8], target: &[u8]) -> i32 {
    if query.is_empty() || target.is_empty() {
        return -1;
    }
    let mut qi = 0usize;
    let mut span_start: i32 = -1;
    let mut span_end: i32 = -1;
    for (i, &ch) in target.iter().enumerate() {
        if qi < query.len() && ch == query[qi] {
            if span_start == -1 {
                span_start = i as i32;
            }
            span_end = i as i32;
            qi += 1;
        }
    }
    if qi != query.len() {
        return -1;
    }
    let span = (span_end - span_start) + 1;
    let compact_bonus = std::cmp::max(0, (query.len() as i32) * 2 - span);
    20 + compact_bonus
}

fn palette_score(rec: &PaletteRecord, query: &str) -> i32 {
    let k = &rec.k;
    let p = &rec.p;
    let v = &rec.v;

    // Exact key match
    if k == query {
        return 160;
    }
    // Key starts with query
    if k.starts_with(query) {
        return 135;
    }
    // Key contains query
    if let Some(pos) = k.find(query) {
        return 120 - std::cmp::min(30, pos as i32);
    }
    // Exact path match
    if p == query {
        return 105;
    }
    // Path starts with query
    if p.starts_with(query) {
        return 95;
    }
    // Path contains query
    if let Some(pos) = p.find(query) {
        return 85 - std::cmp::min(30, pos as i32);
    }
    // Value contains query
    if let Some(pos) = v.find(query) {
        return 60 - std::cmp::min(25, pos as i32);
    }
    // Fuzzy subsequence on key
    let qb = query.as_bytes();
    let fk = fuzzy_subsequence_score(qb, k.as_bytes());
    if fk != -1 {
        return fk;
    }
    // Fuzzy subsequence on path
    let fp = fuzzy_subsequence_score(qb, p.as_bytes());
    if fp != -1 {
        return fp - 3;
    }
    -1
}

pub fn palette_search(state: &mut SearchState, query: &str) -> Vec<PaletteResult> {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return vec![];
    }

    // Candidate narrowing: reuse previous candidates if query extends previous
    let candidate_indexes: Option<&Vec<usize>> =
        if state.palette_last_candidates.is_some() && q.starts_with(&state.palette_last_query) {
            state.palette_last_candidates.as_ref()
        } else {
            None
        };

    let mut top: Vec<(i32, usize)> = Vec::with_capacity(61);
    let mut worst_score = i32::MAX;
    let mut worst_pos: usize = 0;
    let mut hits: usize = 0;
    let mut next_candidates: Vec<usize> = Vec::new();

    let mut consider = |rec_idx: usize| {
        let rec = &state.palette_records[rec_idx];
        let score = palette_score(rec, &q);
        if score < 0 {
            return;
        }
        hits += 1;
        if next_candidates.len() < 25000 {
            next_candidates.push(rec_idx);
        }
        if top.len() < 60 {
            top.push((score, rec_idx));
            if score < worst_score {
                worst_score = score;
                worst_pos = top.len() - 1;
            }
            return;
        }
        if score <= worst_score {
            return;
        }
        top[worst_pos] = (score, rec_idx);
        // Recalculate worst
        worst_score = top[0].0;
        worst_pos = 0;
        for (i, &(s, _)) in top.iter().enumerate().skip(1) {
            if s < worst_score {
                worst_score = s;
                worst_pos = i;
            }
        }
    };

    if let Some(candidates) = candidate_indexes {
        for &idx in candidates {
            consider(idx);
        }
    } else {
        for i in 0..state.palette_records.len() {
            consider(i);
        }
    }

    // Cache candidates for narrowing
    if q.len() >= 2 && hits > 0 && hits <= 25000 && next_candidates.len() == hits {
        state.palette_last_candidates = Some(next_candidates);
        state.palette_last_query = q.clone();
    } else {
        state.palette_last_candidates = None;
        state.palette_last_query = q;
    }

    top.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));

    top.iter()
        .map(|&(_, idx)| {
            let e = &state.entries[idx];
            PaletteResult {
                key: e.key.clone(),
                path: e.path.clone(),
                formatted_value: e.formatted_value.clone(),
                raw_type: e.raw_type.clone(),
                path_array: e.path_array.clone(),
            }
        })
        .collect()
}
