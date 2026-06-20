// Standalone seed script for MAREA PocketBase
// Populates 72 unit records (48 Marea + 24 Selva) and sets city/state on developments
// Requires Node 18+ (native fetch)
//
// Usage:
//   PB_URL=http://localhost:8090 PB_ADMIN_EMAIL=admin@example.com PB_ADMIN_PASSWORD=secret node pocketbase/seed.js

var PB_URL = process.env.PB_URL || 'http://localhost:8090';
var ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL;
var ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('ERROR: PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD environment variables are required.');
    console.error('Usage: PB_URL=http://localhost:8090 PB_ADMIN_EMAIL=admin@example.com PB_ADMIN_PASSWORD=secret node pocketbase/seed.js');
    process.exit(1);
}

function delay(ms) {
    return new Promise(function(resolve) {
        setTimeout(resolve, ms || 50);
    });
}

async function apiCall(method, path, body, token) {
    var headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = 'Bearer ' + token;
    }
    var opts = { method: method, headers: headers };
    if (body) {
        opts.body = JSON.stringify(body);
    }
    var res = await fetch(PB_URL + path, opts);
    if (!res.ok) {
        var errText = await res.text();
        console.error('API error ' + res.status + ' on ' + method + ' ' + path + ': ' + errText);
        if (body && body.unit_number) {
            console.error('  Failed record: ' + body.unit_number);
        }
        return null;
    }
    return await res.json();
}

async function authenticate() {
    var data = await apiCall('POST', '/api/collections/_superusers/auth-with-password', {
        identity: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
    });
    if (!data || !data.token) {
        throw new Error('Superadmin auth failed -- check PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD');
    }
    console.log('Authenticated as superadmin.');
    return data.token;
}

async function lookupDevelopments(token) {
    var data = await apiCall('GET', '/api/collections/developments/records?filter=' + encodeURIComponent("(slug='marea-33' || slug='selva-36')"), null, token);
    if (!data || !data.items) {
        throw new Error('Failed to look up developments');
    }
    var devIds = {};
    for (var i = 0; i < data.items.length; i++) {
        devIds[data.items[i].slug] = data.items[i].id;
    }
    if (!devIds['marea-33'] || !devIds['selva-36']) {
        throw new Error('Could not find both developments. Found: ' + Object.keys(devIds).join(', '));
    }
    console.log('Found developments: marea-33=' + devIds['marea-33'] + ', selva-36=' + devIds['selva-36']);
    return devIds;
}

async function updateDevelopmentCityState(token, devIds) {
    var slugs = Object.keys(devIds);
    for (var i = 0; i < slugs.length; i++) {
        var slug = slugs[i];
        var result = await apiCall('PATCH', '/api/collections/developments/records/' + devIds[slug], {
            city: 'the Mexican Caribbean',
            state: 'Quintana Roo'
        }, token);
        if (result) {
            console.log('Updated city/state on ' + slug);
        }
        await delay(50);
    }
}



// =========================================================
// Marea 33 -- Coral tower (26 units: PB + floors 1-6, up to 4 per floor)
// PB-F2: studios (48 m2), F3-F6: 1br_loft (53 m2)
// Real availability from March 2026 image
// =========================================================
var coral = [
    // PB (Planta Baja)
    { unit_number: '4',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '3',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '2',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'sold' },
    { unit_number: '1',   tower: 'Coral', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    // Floor 1
    { unit_number: '104', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '103', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '102', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '101', tower: 'Coral', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'sold' },
    // Floor 2
    { unit_number: '204', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'sold' },
    { unit_number: '203', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'sold' },
    { unit_number: '202', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'available' },
    { unit_number: '201', tower: 'Coral', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'sold' },
    // Floor 3 (all sold)
    { unit_number: '304', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    { unit_number: '303', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    { unit_number: '302', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    { unit_number: '301', tower: 'Coral', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    // Floor 4
    { unit_number: '404', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    { unit_number: '403', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'available' },
    { unit_number: '402', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    { unit_number: '401', tower: 'Coral', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    // Floor 5
    { unit_number: '504', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'sold' },
    { unit_number: '503', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'sold' },
    { unit_number: '502', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'sold' },
    { unit_number: '501', tower: 'Coral', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'available' },
    // Floor 6 (penthouse)
    { unit_number: '602', tower: 'Coral', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, price_mxn: 0, status: 'available' },
    { unit_number: '601', tower: 'Coral', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, price_mxn: 0, status: 'available' }
];

// =========================================================
// Marea 33 -- Arena tower (22 units: PB + floors 1-6)
// Same layout as Coral EXCEPT: no PB-1, PB-2, no 301, no 401
// =========================================================
var arena = [
    // PB (only 2 units)
    { unit_number: '4',   tower: 'Arena', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '3',   tower: 'Arena', floor: 0, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'reserved' },
    // Floor 1 (all available)
    { unit_number: '104', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '103', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '102', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    { unit_number: '101', tower: 'Arena', floor: 1, unit_type: 'studio', size_m2: 48, price_usd: 225000, price_mxn: 0, status: 'available' },
    // Floor 2 (all available)
    { unit_number: '204', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'available' },
    { unit_number: '203', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'available' },
    { unit_number: '202', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'available' },
    { unit_number: '201', tower: 'Arena', floor: 2, unit_type: 'studio', size_m2: 48, price_usd: 230000, price_mxn: 0, status: 'available' },
    // Floor 3 (no 301)
    { unit_number: '304', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    { unit_number: '303', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'sold' },
    { unit_number: '302', tower: 'Arena', floor: 3, unit_type: '1br_loft', size_m2: 53, price_usd: 250000, price_mxn: 0, status: 'available' },
    // Floor 4 (no 401)
    { unit_number: '404', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    { unit_number: '403', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    { unit_number: '402', tower: 'Arena', floor: 4, unit_type: '1br_loft', size_m2: 53, price_usd: 265000, price_mxn: 0, status: 'sold' },
    // Floor 5
    { unit_number: '504', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'available' },
    { unit_number: '503', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'available' },
    { unit_number: '502', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'sold' },
    { unit_number: '501', tower: 'Arena', floor: 5, unit_type: '1br_loft', size_m2: 53, price_usd: 275000, price_mxn: 0, status: 'sold' },
    // Floor 6 (both sold)
    { unit_number: '602', tower: 'Arena', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, price_mxn: 0, status: 'sold' },
    { unit_number: '601', tower: 'Arena', floor: 6, unit_type: '1br_loft', size_m2: 53, price_usd: 295000, price_mxn: 0, status: 'sold' }
];

// =========================================================
// Selva 36 -- Tower 1 (8 units, floors 1-4, 2 per floor)
// A units: single_1br (50 m2), B units: family_2br (90 m2)
// =========================================================
var tower1 = [
    { unit_number: 'T1-1A', tower: 'Tower 1', floor: 1, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 1975000 },
    { unit_number: 'T1-1B', tower: 'Tower 1', floor: 1, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3025000 },
    { unit_number: 'T1-2A', tower: 'Tower 1', floor: 2, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2025000 },
    { unit_number: 'T1-2B', tower: 'Tower 1', floor: 2, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3100000 },
    { unit_number: 'T1-3A', tower: 'Tower 1', floor: 3, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2075000 },
    { unit_number: 'T1-3B', tower: 'Tower 1', floor: 3, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3175000 },
    { unit_number: 'T1-4A', tower: 'Tower 1', floor: 4, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2125000 },
    { unit_number: 'T1-4B', tower: 'Tower 1', floor: 4, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3250000 }
];

// =========================================================
// Selva 36 -- Tower 2 (8 units, floors 1-4, 2 per floor)
// =========================================================
var tower2 = [
    { unit_number: 'T2-1A', tower: 'Tower 2', floor: 1, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 1975000 },
    { unit_number: 'T2-1B', tower: 'Tower 2', floor: 1, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3025000 },
    { unit_number: 'T2-2A', tower: 'Tower 2', floor: 2, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2025000 },
    { unit_number: 'T2-2B', tower: 'Tower 2', floor: 2, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3100000 },
    { unit_number: 'T2-3A', tower: 'Tower 2', floor: 3, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2075000 },
    { unit_number: 'T2-3B', tower: 'Tower 2', floor: 3, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3175000 },
    { unit_number: 'T2-4A', tower: 'Tower 2', floor: 4, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2125000 },
    { unit_number: 'T2-4B', tower: 'Tower 2', floor: 4, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3250000 }
];

// =========================================================
// Selva 36 -- Tower 3 (8 units, floors 1-4, 2 per floor)
// =========================================================
var tower3 = [
    { unit_number: 'T3-1A', tower: 'Tower 3', floor: 1, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 1975000 },
    { unit_number: 'T3-1B', tower: 'Tower 3', floor: 1, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3025000 },
    { unit_number: 'T3-2A', tower: 'Tower 3', floor: 2, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2025000 },
    { unit_number: 'T3-2B', tower: 'Tower 3', floor: 2, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3100000 },
    { unit_number: 'T3-3A', tower: 'Tower 3', floor: 3, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2075000 },
    { unit_number: 'T3-3B', tower: 'Tower 3', floor: 3, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3175000 },
    { unit_number: 'T3-4A', tower: 'Tower 3', floor: 4, unit_type: 'single_1br', size_m2: 50, price_usd: 0, price_mxn: 2125000 },
    { unit_number: 'T3-4B', tower: 'Tower 3', floor: 4, unit_type: 'family_2br', size_m2: 90, price_usd: 0, price_mxn: 3250000 }
];

async function seed() {
    var token = await authenticate();
    var devIds = await lookupDevelopments(token);

    // Update city/state on both developments
    await updateDevelopmentCityState(token, devIds);

    // Combine all units with their development relation
    var mareaUnits = coral.concat(arena);
    var selvaUnits = tower1.concat(tower2, tower3);

    for (var i = 0; i < mareaUnits.length; i++) {
        mareaUnits[i].development = devIds['marea-33'];
    }
    for (var j = 0; j < selvaUnits.length; j++) {
        selvaUnits[j].development = devIds['selva-36'];
    }

    var allUnits = mareaUnits.concat(selvaUnits);
    console.log('Total units to seed: ' + allUnits.length);

    // Clear existing units first (idempotent)
    console.log('Clearing existing units...');
    var existing = await apiCall('GET', '/api/collections/units/records?perPage=500', null, token);
    if (existing && existing.items) {
        for (var d = 0; d < existing.items.length; d++) {
            await apiCall('DELETE', '/api/collections/units/records/' + existing.items[d].id, null, token);
            await delay(30);
        }
        console.log('Cleared ' + existing.items.length + ' existing units.');
    }

    // Create all units sequentially
    var created = 0;
    var counts = { available: 0, reserved: 0, sold: 0 };

    for (var k = 0; k < allUnits.length; k++) {
        var unit = allUnits[k];
        var result = await apiCall('POST', '/api/collections/units/records', unit, token);
        if (result) {
            created++;
            counts[unit.status]++;
        }
        await delay(50);
    }

    console.log('Created ' + created + '/' + allUnits.length + ' units (' + counts.available + ' available, ' + counts.reserved + ' reserved, ' + counts.sold + ' sold)');

    if (created < allUnits.length) {
        console.error('WARNING: ' + (allUnits.length - created) + ' units failed to create.');
    }
}

seed().catch(function(err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
});
