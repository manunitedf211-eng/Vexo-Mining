const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "db.json");

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function readDb() {
    if (!fs.existsSync(DB_FILE)) {
        const initial = {
            users: {},
            controls: {},
            tokenPrice: 0.00125,
            proofChannel: "@Topup_proof",
            customAds: [],
            customTasks: [],
            sponsorProfiles: [],
            broadcasts: []
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
        return initial;
    }
    try {
        return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    } catch (e) {
        return { users: {}, controls: {}, tokenPrice: 0.00125, broadcasts: [] };
    }
}

function writeDb(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

app.get("/", (req, res) => {
    res.json({ ok: true, service: "Vexo Mining Render API", database: "active" });
});

app.get("/api/state", (req, res) => {
    const db = readDb();
    res.json({
        ok: true,
        controls: db.controls || {},
        tokenPrice: db.tokenPrice || 0.00125,
        proofChannel: db.proofChannel || "",
        customAds: db.customAds || [],
        customTasks: db.customTasks || [],
        sponsorProfiles: db.sponsorProfiles || [],
        usersCount: Object.keys(db.users || {}).length,
        users: db.users || {}
    });
});

app.post("/api/sync-user", (req, res) => {
    const { uid, userData, globalConfig } = req.body || {};
    if (!uid) return res.status(400).json({ ok: false, error: "Missing uid" });

    const db = readDb();
    db.users = db.users || {};
    const existing = db.users[String(uid)] || {};

    db.users[String(uid)] = Object.assign({}, existing, userData, {
        uid: String(uid),
        updatedAt: new Date().toISOString()
    });

    if (globalConfig) {
        if (globalConfig.controls) db.controls = globalConfig.controls;
        if (globalConfig.tokenPrice) db.tokenPrice = globalConfig.tokenPrice;
        if (globalConfig.proofChannel !== undefined) db.proofChannel = globalConfig.proofChannel;
        if (globalConfig.customAds) db.customAds = globalConfig.customAds;
        if (globalConfig.customTasks) db.customTasks = globalConfig.customTasks;
        if (globalConfig.sponsorProfiles) db.sponsorProfiles = globalConfig.sponsorProfiles;
    }

    writeDb(db);
    res.json({
        ok: true,
        user: db.users[String(uid)],
        controls: db.controls,
        tokenPrice: db.tokenPrice,
        proofChannel: db.proofChannel
    });
});

app.post("/api/broadcast", (req, res) => {
    const { adminId, type, mediaUrl, text } = req.body || {};
    if (String(adminId) !== "8797798511") {
        return res.status(403).json({ ok: false, error: "Unauthorized" });
    }
    const db = readDb();
    db.broadcasts = db.broadcasts || [];
    const item = {
        id: "bc_" + Date.now(),
        type: type || "text",
        mediaUrl: mediaUrl || "",
        text: text || "",
        createdAt: new Date().toISOString()
    };
    db.broadcasts.unshift(item);
    writeDb(db);
    res.json({ ok: true, broadcast: item, totalUsers: Object.keys(db.users || {}).length });
});

app.listen(PORT, () => {
    console.log("Vexo Mining server running on port " + PORT);
});
