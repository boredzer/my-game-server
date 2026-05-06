import { Server, Room } from "colyseus";
import http from "http";
import express from "express";
import cors from "cors";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const gameServer = new Server({
    transport: new WebSocketTransport({ server })
});

// --- State & Player Schema ---
class Player extends Schema {
    constructor(x, y) {
        super();
        this.x = x;
        this.y = y;
    }
}
defineTypes(Player, { x: "number", y: "number" });

class MyState extends Schema {
    constructor() {
        super();
        this.players = new MapSchema();
    }
}
defineTypes(MyState, { players: { map: Player } });

// --- Room Logic ---
class MyRoom extends Room {
    onCreate(options) {
        this.setState(new MyState());
        // เก็บ ID ช่องไว้ใน Metadata (เผื่อใช้แสดงผล)
        this.setMetadata({ channelId: options.discordChannelId });

        this.onMessage("move", (client, data) => {
            const player = this.state.players.get(client.sessionId);
            if (player) {
                player.x += data.x;
                player.y += data.y;
            }
        });
        console.log(`✅ Room created for Channel: ${options.discordChannelId}`);
    }

    onJoin(client, options) {
        const newPlayer = new Player(Math.floor(Math.random() * 380), Math.floor(Math.random() * 380));
        this.state.players.set(client.sessionId, newPlayer);
        console.log(`👤 ${client.sessionId} joined channel: ${options.discordChannelId}`);
    }

    onLeave(client) {
        this.state.players.delete(client.sessionId);
    }
}

// 🚀 หัวใจสำคัญ: แยกห้องตาม discordChannelId
gameServer.define("game", MyRoom).filterBy(['discordChannelId']);

gameServer.listen(process.env.PORT || 2567).then(() => {
    console.log("🚀 Server is ready on port 2567");
});
