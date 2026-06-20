// PocketBase v0.23+ migration: Add city and state fields to developments
// Both Marea 33 and Selva 36 are in the Mexican Caribbean, Quintana Roo

migrate(function(app) {
    var collection = app.findCollectionByNameOrId("developments");

    collection.fields.push({ name: "city", type: "text", max: 100 });
    collection.fields.push({ name: "state", type: "text", max: 100 });
    app.save(collection);

    // Set city/state on Marea 33
    var marea = app.findFirstRecordByFilter("developments", "slug = 'marea-33'");
    marea.set("city", "the Mexican Caribbean");
    marea.set("state", "Quintana Roo");
    app.save(marea);

    // Set city/state on Selva 36
    var selva = app.findFirstRecordByFilter("developments", "slug = 'selva-36'");
    selva.set("city", "the Mexican Caribbean");
    selva.set("state", "Quintana Roo");
    app.save(selva);
}, function(app) {
    var collection = app.findCollectionByNameOrId("developments");
    collection.fields = collection.fields.filter(function(f) {
        return f.name !== "city" && f.name !== "state";
    });
    app.save(collection);
});
