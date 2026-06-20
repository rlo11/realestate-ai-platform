// PocketBase migration: Create call_logs collection — Retell AI voice call transcripts and sentiment

migrate(function(app) {
    var leadsCollection = app.findCollectionByNameOrId("leads");

    var collection = new Collection({
        type: "base",
        name: "call_logs",
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "",
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
            { name: "lead", type: "relation", collectionId: leadsCollection.id, maxSelect: 1 },
            { name: "caller_phone", type: "text", max: 20 },
            { name: "duration_sec", type: "number" },
            { name: "sentiment", type: "select", values: ["positive", "neutral", "negative"] },
            { name: "transcript", type: "text" },
            { name: "summary", type: "text" },
            { name: "qualification_data", type: "json" }
        ],
        indexes: [
            "CREATE INDEX idx_call_logs_lead ON call_logs (lead)",
            "CREATE INDEX idx_call_logs_created ON call_logs (created)"
        ]
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("call_logs");
    app.delete(collection);
});
