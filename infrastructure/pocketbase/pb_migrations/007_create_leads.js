// PocketBase migration: Create leads collection — prospects from all channels with pipeline stages and scoring

migrate(function(app) {
    var agentsCollection = app.findCollectionByNameOrId("agents");
    var devsCollection = app.findCollectionByNameOrId("developments");

    var collection = new Collection({
        type: "base",
        name: "leads",
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "",
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
        fields: [
            { name: "name", type: "text", required: true, max: 100 },
            { name: "phone", type: "text", max: 20 },
            { name: "email", type: "text", max: 200 },
            { name: "source", type: "select", required: true, values: ["web_form", "chat", "whatsapp", "voice", "walk_in", "expo", "referral"] },
            { name: "stage", type: "select", required: true, values: ["nuevo", "contactado", "calificado", "visita_agendada", "negociacion", "reservado", "cerrado", "perdido"] },
            { name: "development_interest", type: "relation", collectionId: devsCollection.id, maxSelect: 1 },
            { name: "assigned_agent", type: "relation", collectionId: agentsCollection.id, maxSelect: 1 },
            { name: "score", type: "number" },
            { name: "budget_range", type: "select", values: ["under_100k", "100k_200k", "200k_350k", "350k_plus"] },
            { name: "investment_timeline", type: "select", values: ["immediate", "3_months", "6_months", "1_year_plus"] },
            { name: "nationality", type: "select", values: ["mexican", "foreign"] },
            { name: "responded_to_followup", type: "bool" },
            { name: "visited_property", type: "bool" },
            { name: "downloaded_brochure", type: "bool" },
            { name: "first_contacted_at", type: "date" },
            { name: "qualified_at", type: "date" },
            { name: "visit_scheduled_at", type: "date" },
            { name: "reserved_at", type: "date" },
            { name: "closed_at", type: "date" },
            { name: "notes", type: "text" }
        ],
        indexes: [
            "CREATE INDEX idx_leads_stage ON leads (stage)",
            "CREATE INDEX idx_leads_source ON leads (source)",
            "CREATE INDEX idx_leads_assigned_agent ON leads (assigned_agent)",
            "CREATE INDEX idx_leads_development_interest ON leads (development_interest)",
            "CREATE INDEX idx_leads_score ON leads (score)",
            "CREATE INDEX idx_leads_created ON leads (created)"
        ]
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("leads");
    app.delete(collection);
});
