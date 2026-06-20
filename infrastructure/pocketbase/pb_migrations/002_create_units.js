// PocketBase v0.23+ migration: Create units collection
// Individual condos linked to a development via relation
// Public read for availability display, authenticated write for agents

migrate(function(app) {
    var devCollection = app.findCollectionByNameOrId("developments");

    var collection = new Collection({
        type: "base",
        name: "units",
        listRule: "",
        viewRule: "",
        createRule: null,
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
            { name: "development", type: "relation", required: true, collectionId: devCollection.id, maxSelect: 1 },
            { name: "unit_number", type: "text", required: true, max: 20 },
            { name: "tower", type: "text", max: 50 },
            { name: "floor", type: "number" },
            { name: "unit_type", type: "select", required: true, values: ["studio", "1br_loft", "single_1br", "family_2br"] },
            { name: "size_m2", type: "number", required: true },
            { name: "price_usd", type: "number" },
            { name: "price_mxn", type: "number" },
            { name: "status", type: "select", required: true, values: ["available", "reserved", "sold"] },
            { name: "features", type: "json" },
            { name: "notes", type: "text", max: 500 }
        ],
        indexes: [
            "CREATE INDEX idx_units_development ON units (development)",
            "CREATE INDEX idx_units_status ON units (status)"
        ]
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("units");
    app.delete(collection);
});
