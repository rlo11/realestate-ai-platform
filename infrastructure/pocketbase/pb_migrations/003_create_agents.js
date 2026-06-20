// PocketBase v0.23+ migration: Create agents auth collection
// Sales team login with role-based access
// Superadmin creates agents, agents can only update their own profile

migrate(function(app) {
    var collection = new Collection({
        type: "auth",
        name: "agents",
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null,
        updateRule: "@request.auth.id = id",
        deleteRule: null,
        fields: [
            { name: "name", type: "text", required: true, max: 100 },
            { name: "role", type: "select", values: ["admin", "agent"] },
            { name: "phone", type: "text", max: 20 },
            { name: "avatar", type: "file", maxSelect: 1 }
        ],
        passwordAuth: { enabled: true },
        oauth2: { enabled: false }
    });
    app.save(collection);
}, function(app) {
    var collection = app.findCollectionByNameOrId("agents");
    app.delete(collection);
});
