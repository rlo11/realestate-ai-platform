// PocketBase migration: Create activities collection — append-only event log per lead

migrate(function(app) {
    var leadsCollection = app.findCollectionByNameOrId("leads");
    var agentsCollection = app.findCollectionByNameOrId("agents");

    var collection = new Collection({
        type: "base",
        name: "activities",
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "",
        updateRule: null,
        deleteRule: null,
        fields: [
            { name: "lead", type: "relation", required: true, collectionId: leadsCollection.id, maxSelect: 1 },
            { name: "agent", type: "relation", collectionId: agentsCollection.id, maxSelect: 1 },
            { name: "type", type: "select", required: true, values: ["stage_change", "note", "call", "message", "visit", "assignment"] },
            { name: "body", type: "text" },
            { name: "meta", type: "json" }
        ],
        indexes: [
            "CREATE INDEX idx_activities_lead ON activities (lead)",
            "CREATE INDEX idx_activities_lead_created ON activities (lead, created)"
        ]
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("activities");
    app.delete(collection);
});
