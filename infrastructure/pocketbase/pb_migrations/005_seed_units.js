// PocketBase v0.23+ migration: Seed units for Marea 33 and Selva 36
// Marea: 44 units across Coral/Arena towers (mostly sold)
// Selva: 24 representative units across 3 towers (mixed availability)
// CRITICAL: No buyer names -- sold units only have status "sold"

migrate(function(app) {
    var units = app.findCollectionByNameOrId("units");
    var marea = app.findFirstRecordByFilter("developments", "slug = 'marea-33'");
    var selva = app.findFirstRecordByFilter("developments", "slug = 'selva-36'");

    // Helper to create and save a unit
    function createUnit(dev, data) {
        var unit = new Record(units);
        unit.set("development", dev.id);
        unit.set("unit_number", data.unit_number);
        unit.set("tower", data.tower);
        unit.set("floor", data.floor);
        unit.set("unit_type", data.unit_type);
        unit.set("size_m2", data.size_m2);
        unit.set("price_usd", data.price_usd || 0);
        unit.set("price_mxn", data.price_mxn || 0);
        unit.set("status", data.status);
        unit.set("features", data.features || []);
        unit.set("notes", data.notes || "");
        app.save(unit);
    }

    // =========================================================
    // Marea 33 — Coral Tower (22 units, floors 1-11, 2 per floor)
    // Mix: floors 1-3 are studios (6 units), floors 4-11 are 1br_loft (16 units)
    // Mostly sold: 18 sold, 2 reserved, 2 available
    // =========================================================

    // Coral tower status map: S=sold, R=reserved, A=available
    // F1A:S, F1B:S, F2A:S, F2B:S, F3A:S, F3B:S,
    // F4A:S, F4B:S, F5A:S, F5B:R, F6A:S, F6B:S,
    // F7A:S, F7B:S, F8A:S, F8B:A, F9A:S, F9B:S,
    // F10A:R, F10B:S, F11A:A, F11B:S

    var coral = [
        { unit_number: "F1A", tower: "Coral", floor: 1, unit_type: "studio", size_m2: 48, price_usd: 225000, status: "sold" },
        { unit_number: "F1B", tower: "Coral", floor: 1, unit_type: "studio", size_m2: 48, price_usd: 225000, status: "sold" },
        { unit_number: "F2A", tower: "Coral", floor: 2, unit_type: "studio", size_m2: 48, price_usd: 230000, status: "sold" },
        { unit_number: "F2B", tower: "Coral", floor: 2, unit_type: "studio", size_m2: 48, price_usd: 230000, status: "sold" },
        { unit_number: "F3A", tower: "Coral", floor: 3, unit_type: "studio", size_m2: 48, price_usd: 235000, status: "sold" },
        { unit_number: "F3B", tower: "Coral", floor: 3, unit_type: "studio", size_m2: 48, price_usd: 235000, status: "sold" },
        { unit_number: "F4A", tower: "Coral", floor: 4, unit_type: "1br_loft", size_m2: 53, price_usd: 275000, status: "sold" },
        { unit_number: "F4B", tower: "Coral", floor: 4, unit_type: "1br_loft", size_m2: 53, price_usd: 275000, status: "sold" },
        { unit_number: "F5A", tower: "Coral", floor: 5, unit_type: "1br_loft", size_m2: 53, price_usd: 280000, status: "sold" },
        { unit_number: "F5B", tower: "Coral", floor: 5, unit_type: "1br_loft", size_m2: 53, price_usd: 280000, status: "reserved" },
        { unit_number: "F6A", tower: "Coral", floor: 6, unit_type: "1br_loft", size_m2: 53, price_usd: 285000, status: "sold" },
        { unit_number: "F6B", tower: "Coral", floor: 6, unit_type: "1br_loft", size_m2: 53, price_usd: 285000, status: "sold" },
        { unit_number: "F7A", tower: "Coral", floor: 7, unit_type: "1br_loft", size_m2: 53, price_usd: 290000, status: "sold" },
        { unit_number: "F7B", tower: "Coral", floor: 7, unit_type: "1br_loft", size_m2: 53, price_usd: 290000, status: "sold" },
        { unit_number: "F8A", tower: "Coral", floor: 8, unit_type: "1br_loft", size_m2: 53, price_usd: 295000, status: "sold" },
        { unit_number: "F8B", tower: "Coral", floor: 8, unit_type: "1br_loft", size_m2: 53, price_usd: 295000, status: "available" },
        { unit_number: "F9A", tower: "Coral", floor: 9, unit_type: "1br_loft", size_m2: 53, price_usd: 300000, status: "sold" },
        { unit_number: "F9B", tower: "Coral", floor: 9, unit_type: "1br_loft", size_m2: 53, price_usd: 300000, status: "sold" },
        { unit_number: "F10A", tower: "Coral", floor: 10, unit_type: "1br_loft", size_m2: 53, price_usd: 305000, status: "reserved" },
        { unit_number: "F10B", tower: "Coral", floor: 10, unit_type: "1br_loft", size_m2: 53, price_usd: 305000, status: "sold" },
        { unit_number: "F11A", tower: "Coral", floor: 11, unit_type: "1br_loft", size_m2: 53, price_usd: 310000, status: "available" },
        { unit_number: "F11B", tower: "Coral", floor: 11, unit_type: "1br_loft", size_m2: 53, price_usd: 310000, status: "sold" }
    ];

    // =========================================================
    // Marea 33 — Arena Tower (22 units, floors 1-11, 2 per floor)
    // Same mix: floors 1-3 studios, floors 4-11 1br_loft
    // Mostly sold: 18 sold, 2 reserved, 2 available
    // =========================================================

    var arena = [
        { unit_number: "A1A", tower: "Arena", floor: 1, unit_type: "studio", size_m2: 48, price_usd: 225000, status: "sold" },
        { unit_number: "A1B", tower: "Arena", floor: 1, unit_type: "studio", size_m2: 48, price_usd: 225000, status: "sold" },
        { unit_number: "A2A", tower: "Arena", floor: 2, unit_type: "studio", size_m2: 48, price_usd: 230000, status: "sold" },
        { unit_number: "A2B", tower: "Arena", floor: 2, unit_type: "studio", size_m2: 48, price_usd: 230000, status: "sold" },
        { unit_number: "A3A", tower: "Arena", floor: 3, unit_type: "studio", size_m2: 48, price_usd: 235000, status: "sold" },
        { unit_number: "A3B", tower: "Arena", floor: 3, unit_type: "studio", size_m2: 48, price_usd: 235000, status: "sold" },
        { unit_number: "A4A", tower: "Arena", floor: 4, unit_type: "1br_loft", size_m2: 53, price_usd: 275000, status: "sold" },
        { unit_number: "A4B", tower: "Arena", floor: 4, unit_type: "1br_loft", size_m2: 53, price_usd: 275000, status: "sold" },
        { unit_number: "A5A", tower: "Arena", floor: 5, unit_type: "1br_loft", size_m2: 53, price_usd: 280000, status: "sold" },
        { unit_number: "A5B", tower: "Arena", floor: 5, unit_type: "1br_loft", size_m2: 53, price_usd: 280000, status: "sold" },
        { unit_number: "A6A", tower: "Arena", floor: 6, unit_type: "1br_loft", size_m2: 53, price_usd: 285000, status: "reserved" },
        { unit_number: "A6B", tower: "Arena", floor: 6, unit_type: "1br_loft", size_m2: 53, price_usd: 285000, status: "sold" },
        { unit_number: "A7A", tower: "Arena", floor: 7, unit_type: "1br_loft", size_m2: 53, price_usd: 290000, status: "sold" },
        { unit_number: "A7B", tower: "Arena", floor: 7, unit_type: "1br_loft", size_m2: 53, price_usd: 290000, status: "sold" },
        { unit_number: "A8A", tower: "Arena", floor: 8, unit_type: "1br_loft", size_m2: 53, price_usd: 295000, status: "sold" },
        { unit_number: "A8B", tower: "Arena", floor: 8, unit_type: "1br_loft", size_m2: 53, price_usd: 295000, status: "available" },
        { unit_number: "A9A", tower: "Arena", floor: 9, unit_type: "1br_loft", size_m2: 53, price_usd: 300000, status: "sold" },
        { unit_number: "A9B", tower: "Arena", floor: 9, unit_type: "1br_loft", size_m2: 53, price_usd: 300000, status: "reserved" },
        { unit_number: "A10A", tower: "Arena", floor: 10, unit_type: "1br_loft", size_m2: 53, price_usd: 305000, status: "sold" },
        { unit_number: "A10B", tower: "Arena", floor: 10, unit_type: "1br_loft", size_m2: 53, price_usd: 305000, status: "sold" },
        { unit_number: "A11A", tower: "Arena", floor: 11, unit_type: "1br_loft", size_m2: 53, price_usd: 310000, status: "available" },
        { unit_number: "A11B", tower: "Arena", floor: 11, unit_type: "1br_loft", size_m2: 53, price_usd: 310000, status: "sold" }
    ];

    // Save all Marea 33 units
    for (var i = 0; i < coral.length; i++) {
        createUnit(marea, coral[i]);
    }
    for (var j = 0; j < arena.length; j++) {
        createUnit(marea, arena[j]);
    }

    // =========================================================
    // Selva 36 — Tower 1 (8 units, floors 1-4, 2 per floor)
    // Mix: alternating single_1br and family_2br
    // Status: 2 available, 4 reserved, 2 sold
    // =========================================================

    var tower1 = [
        { unit_number: "T1-1A", tower: "Tower 1", floor: 1, unit_type: "single_1br", size_m2: 50, price_mxn: 1975000, status: "sold" },
        { unit_number: "T1-1B", tower: "Tower 1", floor: 1, unit_type: "family_2br", size_m2: 90, price_mxn: 3025000, status: "reserved" },
        { unit_number: "T1-2A", tower: "Tower 1", floor: 2, unit_type: "single_1br", size_m2: 50, price_mxn: 2025000, status: "reserved" },
        { unit_number: "T1-2B", tower: "Tower 1", floor: 2, unit_type: "family_2br", size_m2: 90, price_mxn: 3100000, status: "reserved" },
        { unit_number: "T1-3A", tower: "Tower 1", floor: 3, unit_type: "single_1br", size_m2: 50, price_mxn: 2075000, status: "available" },
        { unit_number: "T1-3B", tower: "Tower 1", floor: 3, unit_type: "family_2br", size_m2: 90, price_mxn: 3175000, status: "reserved" },
        { unit_number: "T1-4A", tower: "Tower 1", floor: 4, unit_type: "single_1br", size_m2: 50, price_mxn: 2125000, status: "sold" },
        { unit_number: "T1-4B", tower: "Tower 1", floor: 4, unit_type: "family_2br", size_m2: 90, price_mxn: 3250000, status: "available" }
    ];

    // =========================================================
    // Selva 36 — Tower 2 (8 units, floors 1-4, 2 per floor)
    // Status: 4 available, 2 reserved, 2 sold
    // =========================================================

    var tower2 = [
        { unit_number: "T2-1A", tower: "Tower 2", floor: 1, unit_type: "single_1br", size_m2: 50, price_mxn: 1975000, status: "sold" },
        { unit_number: "T2-1B", tower: "Tower 2", floor: 1, unit_type: "family_2br", size_m2: 90, price_mxn: 3025000, status: "available" },
        { unit_number: "T2-2A", tower: "Tower 2", floor: 2, unit_type: "single_1br", size_m2: 50, price_mxn: 2025000, status: "reserved" },
        { unit_number: "T2-2B", tower: "Tower 2", floor: 2, unit_type: "family_2br", size_m2: 90, price_mxn: 3100000, status: "available" },
        { unit_number: "T2-3A", tower: "Tower 2", floor: 3, unit_type: "single_1br", size_m2: 50, price_mxn: 2075000, status: "available" },
        { unit_number: "T2-3B", tower: "Tower 2", floor: 3, unit_type: "family_2br", size_m2: 90, price_mxn: 3175000, status: "reserved" },
        { unit_number: "T2-4A", tower: "Tower 2", floor: 4, unit_type: "single_1br", size_m2: 50, price_mxn: 2125000, status: "sold" },
        { unit_number: "T2-4B", tower: "Tower 2", floor: 4, unit_type: "family_2br", size_m2: 90, price_mxn: 3250000, status: "available" }
    ];

    // =========================================================
    // Selva 36 — Tower 3 (8 units, floors 1-4, 2 per floor)
    // Status: 6 available, 1 reserved, 1 sold
    // =========================================================

    var tower3 = [
        { unit_number: "T3-1A", tower: "Tower 3", floor: 1, unit_type: "single_1br", size_m2: 50, price_mxn: 1975000, status: "available" },
        { unit_number: "T3-1B", tower: "Tower 3", floor: 1, unit_type: "family_2br", size_m2: 90, price_mxn: 3025000, status: "available" },
        { unit_number: "T3-2A", tower: "Tower 3", floor: 2, unit_type: "single_1br", size_m2: 50, price_mxn: 2025000, status: "available" },
        { unit_number: "T3-2B", tower: "Tower 3", floor: 2, unit_type: "family_2br", size_m2: 90, price_mxn: 3100000, status: "reserved" },
        { unit_number: "T3-3A", tower: "Tower 3", floor: 3, unit_type: "single_1br", size_m2: 50, price_mxn: 2075000, status: "available" },
        { unit_number: "T3-3B", tower: "Tower 3", floor: 3, unit_type: "family_2br", size_m2: 90, price_mxn: 3175000, status: "available" },
        { unit_number: "T3-4A", tower: "Tower 3", floor: 4, unit_type: "single_1br", size_m2: 50, price_mxn: 2125000, status: "sold" },
        { unit_number: "T3-4B", tower: "Tower 3", floor: 4, unit_type: "family_2br", size_m2: 90, price_mxn: 3250000, status: "available" }
    ];

    // Save all Selva 36 units
    var ekTowers = [tower1, tower2, tower3];
    for (var t = 0; t < ekTowers.length; t++) {
        for (var u = 0; u < ekTowers[t].length; u++) {
            createUnit(selva, ekTowers[t][u]);
        }
    }
}, function(app) {
    // Down: remove seeded records (optional for seed data)
});
