// PocketBase v0.23+ migration: Seed Marea 33 and Selva 36 developments
// Real property data from CLAUDE.md project specs

migrate(function(app) {
    var developments = app.findCollectionByNameOrId("developments");

    // --- Marea 33 ---
    var marea = new Record(developments);
    marea.set("name", "Marea 33");
    marea.set("name_es", "Marea 33");
    marea.set("slug", "marea-33");
    marea.set("description", "44 luxury loft condos just 200 meters from the Caribbean Sea in the Mexican Caribbean. Two towers: Coral and Arena. Studios and 1-bedroom lofts ranging from 48 to 53 square meters.");
    marea.set("description_es", "44 lofts de lujo a solo 200 metros del Mar Caribe en the Mexican Caribbean. Dos torres: Coral y Arena. Studios y lofts de 1 recamara de 48 a 53 metros cuadrados.");
    marea.set("location", { lat: 20.5000, lon: -87.0000 });
    marea.set("address", "the Mexican Caribbean, Quintana Roo, Mexico");
    marea.set("total_units", 44);
    marea.set("unit_types", ["studio", "1br_loft"]);
    marea.set("amenities", ["50m infinity pool", "Gym", "24/7 security", "Yoga area", "Pool bar", "Boutique management"]);
    marea.set("amenities_es", ["Alberca infinita de 50m", "Gimnasio", "Seguridad 24/7", "Area de yoga", "Pool bar", "Administracion boutique"]);
    marea.set("price_from_usd", 225000);
    marea.set("price_from_mxn", 0);
    marea.set("matterport_url", "https://my.matterport.com/show/?m=EXAMPLE000");
    marea.set("status", "active");
    app.save(marea);

    // --- Selva 36 ---
    var selva = new Record(developments);
    selva.set("name", "Selva 36");
    selva.set("name_es", "Selva 36");
    selva.set("slug", "selva-36");
    selva.set("description", "8 residential towers with 8 levels each. Ground floor shopping mall. Rooftop amenities, underground parking, and elevator per tower.");
    selva.set("description_es", "8 torres residenciales de 8 niveles cada una. Plaza comercial en planta baja. Amenidades en rooftop, estacionamiento subterraneo y elevador por torre.");
    selva.set("location", { lat: 20.5000, lon: -87.0000 });
    selva.set("address", "the Mexican Caribbean, Quintana Roo, Mexico");
    selva.set("total_units", 64);
    selva.set("unit_types", ["single_1br", "family_2br"]);
    selva.set("amenities", ["Pool", "Jacuzzi", "Rooftop lounge", "Firepit", "Gym", "Steam room", "Coworking", "Podcast room", "Cinema", "Kids playroom"]);
    selva.set("amenities_es", ["Alberca", "Jacuzzi", "Rooftop lounge", "Fogata", "Gimnasio", "Vapor", "Coworking", "Sala de podcast", "Cine", "Ludoteca"]);
    selva.set("price_from_usd", 0);
    selva.set("price_from_mxn", 1975000);
    selva.set("status", "active");
    app.save(selva);
}, function(app) {
    // Down: remove seeded records (optional for seed data)
});
