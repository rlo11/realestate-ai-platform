// PocketBase v0.23+ migration: Create developments collection
// Stores Marea 33, Selva 36, and future developments
// Public read for website availability display, authenticated write for agents

migrate(function(app) {
    var collection = new Collection({
        type: "base",
        name: "developments",
        listRule: "",
        viewRule: "",
        createRule: null,
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
            { name: "name", type: "text", required: true, max: 100 },
            { name: "name_es", type: "text", required: true, max: 100 },
            { name: "slug", type: "text", required: true, max: 50 },
            { name: "description", type: "editor" },
            { name: "description_es", type: "editor" },
            { name: "location", type: "geoPoint" },
            { name: "address", type: "text", max: 200 },
            { name: "total_units", type: "number" },
            { name: "unit_types", type: "json" },
            { name: "amenities", type: "json" },
            { name: "amenities_es", type: "json" },
            { name: "price_from_usd", type: "number" },
            { name: "price_from_mxn", type: "number" },
            { name: "gallery", type: "file", maxSelect: 20 },
            { name: "brochure", type: "file", maxSelect: 1 },
            { name: "matterport_url", type: "url" },
            { name: "status", type: "select", values: ["active", "coming_soon", "sold_out"] }
        ],
        indexes: [
            "CREATE UNIQUE INDEX idx_developments_slug ON developments (slug)"
        ]
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("developments");
    app.delete(collection);
});
