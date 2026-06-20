// Fix Marea 33 unit data in PocketBase
// Replaces fabricated 11-floor/2-unit data with real tower layout from March 2026 availability image
//
// Usage:
//   PB_URL=https://api.marea-capital.example PB_ADMIN_EMAIL=admin@example.com PB_ADMIN_PASSWORD=secret node pocketbase/fix-marea-units.js
//
// What it does:
//   1. Deletes ALL existing Marea 33 units
//   2. Creates 48 units matching the real Coral/Arena tower layout
//   3. Does NOT touch Selva 36 units

var PB_URL = process.env.PB_URL || 'https://api.marea-capital.example';
var ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL;
var ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('ERROR: PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD required.');
    console.error('Usage: PB_URL=https://api.marea-capital.example PB_ADMIN_EMAIL=admin@example.com PB_ADMIN_PASSWORD=secret node pocketbase/fix-marea-units.js');
    process.exit(1);
}

function delay(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms || 50); });
}

async function apiCall(method, path, body, token) {
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    var opts = { method: method, headers: headers };
    if (body) opts.body = JSON.stringify(body);
    var res = await fetch(PB_URL + path, opts);
    if (!res.ok) {
        var errText = await res.text();
        console.error('API error ' + res.status + ' on ' + method + ' ' + path + ': ' + errText);
        return null;
    }
    var text = await res.text();
    if (!text) return {};
    return JSON.parse(text);
}

// =========================================================
// Marea 33 — Real availability (from March 2026 image)
//
// CORAL tower: 26 units across PB + floors 1-6
// ARENA tower:  22 units across PB + floors 1-6
//   Arena exceptions: no PB-1, PB-2, no 301, no 401
//
// Total: 48 units (23 available, 1 reserved, 24 sold)
// =========================================================

var coral = [
    // PB (Planta Baja) — 4 units
    { unit_number: '4',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '3',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '2',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'sold' },
    { unit_number: '1',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    // Floor 1 — 4 units
    { unit_number: '104', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '103', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '102', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '101', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'sold' },
    // Floor 2 — 4 units
    { unit_number: '204', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'sold' },
    { unit_number: '203', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'sold' },
    { unit_number: '202', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'available' },
    { unit_number: '201', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'sold' },
    // Floor 3 — 4 units (all sold)
    { unit_number: '304', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    { unit_number: '303', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    { unit_number: '302', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    { unit_number: '301', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    // Floor 4 — 4 units
    { unit_number: '404', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    { unit_number: '403', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'available' },
    { unit_number: '402', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    { unit_number: '401', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    // Floor 5 — 4 units
    { unit_number: '504', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'sold' },
    { unit_number: '503', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'sold' },
    { unit_number: '502', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'sold' },
    { unit_number: '501', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'available' },
    // Floor 6 (penthouse) — 2 units
    { unit_number: '602', tower: 'Coral', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, status: 'available' },
    { unit_number: '601', tower: 'Coral', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, status: 'available' }
];

var arena = [
    // PB (Planta Baja) — 2 units (no 1 or 2)
    { unit_number: '4',   tower: 'Arena', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '3',   tower: 'Arena', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'reserved' },
    // Floor 1 — 4 units (all available)
    { unit_number: '104', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '103', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '102', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    { unit_number: '101', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, status: 'available' },
    // Floor 2 — 4 units (all available)
    { unit_number: '204', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'available' },
    { unit_number: '203', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'available' },
    { unit_number: '202', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'available' },
    { unit_number: '201', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, status: 'available' },
    // Floor 3 — 3 units (no 301)
    { unit_number: '304', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    { unit_number: '303', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'sold' },
    { unit_number: '302', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, status: 'available' },
    // Floor 4 — 3 units (no 401)
    { unit_number: '404', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    { unit_number: '403', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    { unit_number: '402', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, status: 'sold' },
    // Floor 5 — 4 units
    { unit_number: '504', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'available' },
    { unit_number: '503', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'available' },
    { unit_number: '502', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'sold' },
    { unit_number: '501', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, status: 'sold' },
    // Floor 6 (penthouse) — 2 units (both sold)
    { unit_number: '602', tower: 'Arena', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, status: 'sold' },
    { unit_number: '601', tower: 'Arena', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, status: 'sold' }
];

async function fix() {
    console.log('Connecting to ' + PB_URL + '...');

    // Authenticate
    var authData = await apiCall('POST', '/api/collections/_superusers/auth-with-password', {
        identity: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
    });
    if (!authData || !authData.token) {
        throw new Error('Auth failed -- check credentials');
    }
    var token = authData.token;
    console.log('Authenticated.');

    // Find Marea 33 development
    var devData = await apiCall('GET', '/api/collections/developments/records?filter=' + encodeURIComponent("slug='marea-33'"), null, token);
    if (!devData || !devData.items || devData.items.length === 0) {
        throw new Error('Marea 33 development not found in PocketBase');
    }
    var mareaId = devData.items[0].id;
    console.log('Found Marea 33: ' + mareaId);

    // Delete existing Marea 33 units
    console.log('Deleting existing Marea 33 units...');
    var existing = await apiCall('GET', '/api/collections/units/records?filter=' + encodeURIComponent("development='" + mareaId + "'") + '&perPage=500', null, token);
    var deleted = 0;
    if (existing && existing.items) {
        for (var d = 0; d < existing.items.length; d++) {
            await apiCall('DELETE', '/api/collections/units/records/' + existing.items[d].id, null, token);
            deleted++;
            await delay(30);
        }
    }
    console.log('Deleted ' + deleted + ' old units.');

    // Create correct units
    var allUnits = coral.concat(arena);
    var created = 0;
    var counts = { available: 0, reserved: 0, sold: 0 };

    console.log('Creating ' + allUnits.length + ' correct units...');
    for (var i = 0; i < allUnits.length; i++) {
        var unit = allUnits[i];
        var record = {
            development: mareaId,
            unit_number: unit.unit_number,
            tower: unit.tower,
            floor: unit.floor,
            unit_type: unit.unit_type,
            size_m2: unit.size_m2,
            price_usd: unit.price_usd,
            price_mxn: 0,
            status: unit.status,
            features: [],
            notes: ''
        };
        var result = await apiCall('POST', '/api/collections/units/records', record, token);
        if (result) {
            created++;
            counts[unit.status]++;
        }
        await delay(50);
    }

    console.log('\nDone! Created ' + created + '/' + allUnits.length + ' units:');
    console.log('  Available: ' + counts.available);
    console.log('  Reserved:  ' + counts.reserved);
    console.log('  Sold:      ' + counts.sold);

    if (created < allUnits.length) {
        console.error('WARNING: ' + (allUnits.length - created) + ' units failed to create.');
    }
}

fix().catch(function(err) {
    console.error('Fix failed:', err.message);
    process.exit(1);
});
