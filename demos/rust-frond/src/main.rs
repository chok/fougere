//! telemetry — un Frond Fougère écrit en Rust.
//!
//! Il ne connaît ni TypeScript, ni Kysely, ni Pothos, ni `entity({...})`.
//! Il honore exactement deux choses :
//!
//!   1. le contrat d'appel   — POST /_fougere/call, JSON-RPC 2.0, `method = "address.op"`,
//!                             `params` = l'InvocationContext ({ params, query, input, state })
//!   2. la carte d'identité  — `rpc.discover` rend ce qu'il héberge, schéma compris
//!
//! Tout le reste lui appartient : le stockage, le langage, le juge.
//! Côté TS personne ne peut le distinguer d'un frond local.

use axum::{extract::State, routing::post, Json, Router};
use serde::Serialize;
use serde_json::{json, Map, Value};
use std::sync::{Arc, Mutex};

// ─── La déclaration — une seule, deux projections ───────────────────
//
// `entity({...})` n'existe pas ici, mais son GESTE si : on énonce les champs une
// fois, et le type Rust comme la carte en sont dérivés. La version précédente de
// ce fichier les écrivait tous les deux à la main — `struct Sensor` d'un côté,
// le `json!` de la carte de l'autre — donc rien ne signalait qu'un champ ajouté
// à l'un manquait à l'autre. Une duplication tenue à la main est la seule chose
// que ce dépôt refuse partout ailleurs ; elle n'avait pas sa place dans la démo
// qui sert à le montrer.
//
// `macro_rules!` suffit — pas de crate proc-macro, pas de dépendance ajoutée.
// Ce qu'un vrai portage écrirait, c'est `#[derive(Fougere)]` sur la struct : le
// même geste, à un cran de confort au-dessus.

/// `recorded_at` → `recordedAt` — la même convention que `#[serde(rename_all)]`,
/// appliquée à la carte pour que les deux projections nomment le champ pareil.
fn camel(snake: &str) -> String {
    let mut out = String::with_capacity(snake.len());
    let mut upper = false;
    for ch in snake.chars() {
        if ch == '_' {
            upper = true;
        } else if upper {
            out.extend(ch.to_uppercase());
            upper = false;
        } else {
            out.push(ch);
        }
    }
    out
}

macro_rules! frond_entity {
    (
        $name:ident as $card_name:literal {
            $( $field:ident : $ty:ty , $req:ident , $schema:tt );* $(;)?
        }
    ) => {
        #[derive(Clone, Serialize)]
        #[serde(rename_all = "camelCase")]
        struct $name {
            $( $field: $ty, )*
        }

        /// La carte — dérivée de la déclaration ci-dessus, jamais tenue à côté.
        fn sensor_card() -> Value {
            let mut properties = Map::new();
            let mut required: Vec<Value> = Vec::new();
            $(
                let key = camel(stringify!($field));
                if stringify!($req) == "required" {
                    required.push(Value::String(key.clone()));
                }
                properties.insert(key, json!($schema));
            )*
            json!({
                "title": $card_name,
                "type": "object",
                "properties": Value::Object(properties),
                "required": Value::Array(required),
                "x-fougere-version": 1,
                "x-fougere-vendor": "fougere"
            })
        }
    };
}

// ─── Le domaine — il n'existe qu'ici ────────────────────────────────
//
// `shape` EST du JSON Schema, au niveau supérieur. Les trois autres axes
// (role, lifecycle, boundary) vivent sous `x-fougere`, le slot d'extension
// standard. `Card.toSchema()` rebuilds a living schema on the TypeScript side.

frond_entity! {
    Sensor as "sensor" {
        id: String, optional, {
            "type": "string",
            "format": "uuid",
            "description": "Identité — le frond la génère, jamais le client.",
            "x-fougere": {
                "role": { "primary": true },
                "lifecycle": { "create": { "generate": "uuid" } }
            }
        };
        label: String, required, {
            "type": "string",
            "minLength": 2,
            "maxLength": 40,
            "description": "Nom lisible de la sonde."
        };
        celsius: f64, required, {
            "type": "number",
            "minimum": -80,
            "maximum": 80,
            "description": "Relevé, en degrés Celsius."
        };
        recorded_at: String, optional, {
            "type": "string",
            "format": "date-time",
            "description": "Horodatage — estampillé à la création, immuable ensuite.",
            "x-fougere": {
                "lifecycle": { "create": "now", "update": "forbidden" }
            }
        };
        // Calculé par le frond. L'axe boundary le ferme en entrée : jamais accepté d'un client.
        checksum: String, optional, {
            "type": "string",
            "description": "Empreinte calculée par le frond — lecture seule.",
            "x-fougere": { "boundary": { "in": "closed" } }
        }
    }
}

impl Sensor {
    fn record(label: String, celsius: f64) -> Self {
        Sensor {
            id: uuid::Uuid::new_v4().to_string(),
            checksum: checksum(&label, celsius),
            recorded_at: chrono::Utc::now().to_rfc3339(),
            label,
            celsius,
        }
    }
}

/// FNV-1a — le frond réalise, personne d'autre ne peut produire cette valeur.
fn checksum(label: &str, celsius: f64) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    let bytes = label.as_bytes().iter().copied().chain(celsius.to_le_bytes());
    for byte in bytes {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
    }
    format!("{hash:016x}")
}

// ─── La carte d'identité ────────────────────────────────────────────
// `sensor_card()` est dérivée de la déclaration plus haut, pas écrite ici.

fn identity_card(state: &AppState) -> Value {
    json!({
        "fronds": [{
            "name": "telemetry",
            // Ce qu'on STOCKE, ce qu'on peut APPELER, et ce qui SORT tout seul.
            "entities": [{ "name": "sensor", "schema": sensor_card() }],
            "facades": [{
                "name": "sensor",
                "ops": state.ops.clone()
            }],
            // Ce frond n'annonce aucun fait. Le dire vaut mieux que l'omettre : la liste
            // vide est une réponse, l'absence est un doute sur la version d'en face.
            "events": []
        }]
    })
}

// ─── Le vocabulaire d'erreur — celui que le TS sait revivre ─────────
// FougereError voyage entier dans `error.data` (jsonrpc.ts:28) ; `error.code`
// reste l'entier réservé par la spec, le code sémantique vit dans la donnée.

#[derive(Serialize)]
struct Failure {
    code: &'static str,
    message: String,
    address: &'static str,
    operation: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    details: Option<Value>,
}

impl Failure {
    fn not_found(message: String, op: &str) -> Self {
        Failure { code: "NOT_FOUND", message, address: "sensor", operation: op.into(), details: None }
    }
}

/// Un refus de validation : le chemin fautif et ce qui cloche.
#[derive(Serialize)]
struct Rejected {
    path: String,
    message: &'static str,
}

// ─── Le juge — la validation juge, le domaine réalise ───────────────
// Volontairement minimal : il applique les règles que la carte annonce, rien
// de plus. Le point de la démo n'est pas la parité des messages, c'est que les
// deux côtés jugent la même chose à partir d'UNE déclaration.

/// Ce qu'un client ne peut pas fournir — les trois exclusions de l'axe io :
/// `role.primary`, `lifecycle.create === 'now'`, `boundary.in === 'closed'`.
fn is_closed(key: &str) -> bool {
    matches!(key, "id" | "recordedAt" | "checksum")
}

fn read_label(object: &Map<String, Value>) -> Result<String, Rejected> {
    let fail = |message| Rejected { path: "label".into(), message };
    match object.get("label") {
        None => Err(fail("Required")),
        Some(Value::String(value)) => match value.chars().count() {
            count if count < 2 => Err(fail("Too short (min 2)")),
            count if count > 40 => Err(fail("Too long (max 40)")),
            _ => Ok(value.clone()),
        },
        Some(_) => Err(fail("Expected a string")),
    }
}

fn read_celsius(object: &Map<String, Value>) -> Result<f64, Rejected> {
    let fail = |message| Rejected { path: "celsius".into(), message };
    match object.get("celsius").map(Value::as_f64) {
        None => Err(fail("Required")),
        Some(None) => Err(fail("Expected a number")),
        Some(Some(value)) if value < -80.0 => Err(fail("Below minimum (-80)")),
        Some(Some(value)) if value > 80.0 => Err(fail("Above maximum (80)")),
        Some(Some(value)) => Ok(value),
    }
}

fn validator(input: &Value) -> Result<(String, f64), Vec<Rejected>> {
    let Some(object) = input.as_object() else {
        return Err(vec![Rejected { path: ".".into(), message: "Expected an object" }]);
    };

    let mut rejected: Vec<Rejected> = object
        .keys()
        .filter(|key| !matches!(key.as_str(), "label" | "celsius"))
        .map(|key| Rejected {
            path: key.clone(),
            message: if is_closed(key) { "Read-only" } else { "Unknown field" },
        })
        .collect();

    match (read_label(object), read_celsius(object)) {
        (Ok(label), Ok(celsius)) if rejected.is_empty() => Ok((label, celsius)),
        (label, celsius) => {
            rejected.extend(label.err());
            rejected.extend(celsius.err());
            Err(rejected)
        }
    }
}

// ─── Les opérations — la façade du frond ────────────────────────────

struct AppState {
    sensors: Mutex<Vec<Sensor>>,
    /// Les termes, pas seulement les noms : ce que l'op fait, et si elle lit ou
    /// écrit. Un appelant qui rencontre ce frond sur le fil n'a rien d'autre.
    ops: Value,
}

fn dispatch(state: &AppState, method: &str, params: &Value) -> Result<Value, Failure> {
    let (address, op) = method.split_once('.').unwrap_or(("", method));

    match (address, op) {
        ("rpc", "discover") => Ok(identity_card(state)),

        ("sensor", "list") => {
            let sensors = state.sensors.lock().unwrap();
            Ok(json!(*sensors))
        }

        ("sensor", "findById") => {
            let id = params.get("params").and_then(|p| p.get("id")).and_then(Value::as_str).unwrap_or("");
            let sensors = state.sensors.lock().unwrap();
            sensors
                .iter()
                .find(|sensor| sensor.id == id)
                .map(|sensor| json!(sensor))
                .ok_or_else(|| Failure::not_found(format!("No sensor '{id}'"), op))
        }

        ("sensor", "record") => {
            let input = params.get("input").cloned().unwrap_or(Value::Null);
            match validator(&input) {
                Ok((label, celsius)) => {
                    let sensor = Sensor::record(label, celsius);
                    state.sensors.lock().unwrap().push(sensor.clone());
                    Ok(json!(sensor))
                }
                Err(rejected) => Err(Failure {
                    code: "VALIDATION_FAILED",
                    message: "Validation failed".into(),
                    address: "sensor",
                    operation: op.into(),
                    details: Some(json!({ "errors": rejected })),
                }),
            }
        }

        _ => Err(Failure::not_found(format!("Unknown operation '{method}' here"), op)),
    }
}

// ─── Le fil — JSON-RPC 2.0, quelques lignes, aucune lib ─────────────

async fn call(State(state): State<Arc<AppState>>, Json(request): Json<Value>) -> Json<Value> {
    let id = request.get("id").cloned().unwrap_or(Value::Null);
    let method = request.get("method").and_then(Value::as_str).unwrap_or("");
    let params = request.get("params").cloned().unwrap_or(json!({}));

    match dispatch(&state, method, &params) {
        Ok(result) => Json(json!({ "jsonrpc": "2.0", "id": id, "result": result })),
        Err(failure) => Json(json!({
            "jsonrpc": "2.0",
            "id": id,
            // -32000 = APP_ERROR : une défaillance applicative, pas un défaut de trame.
            "error": { "code": -32000, "message": failure.message.clone(), "data": failure }
        })),
    }
}

#[tokio::main]
async fn main() {
    let state = Arc::new(AppState {
        sensors: Mutex::new(vec![
            Sensor::record("cuve-nord".into(), 4.2),
            Sensor::record("cuve-sud".into(), 5.1),
        ]),
        ops: json!([
            { "name": "list",     "kind": "query",   "params": [], "output": sensor_card(), "description": "Toutes les mesures connues, la plus récente d'abord." },
            { "name": "findById", "kind": "query",   "params": [{ "name": "id", "from": "param", "schema": { "type": "string" } }], "output": sensor_card(), "description": "Une mesure, désignée par son identifiant." },
            { "name": "record",   "kind": "command", "params": [{ "name": "input", "from": "input" }], "input": sensor_card(), "output": sensor_card(), "description": "Enregistre une mesure. Le frond estampille l'instant et le checksum." }
        ]),
    });

    let app = Router::new().route("/_fougere/call", post(call)).with_state(state);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:4200").await.unwrap();

    println!("telemetry (rust) — frond prêt sur http://localhost:4200");
    println!("  1 frond · 1 entité · 3 opérations · rpc.discover");

    axum::serve(listener, app).await.unwrap();
}
