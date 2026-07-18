from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict
import json

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        # Maps meeting_id -> { participant_id: WebSocket }
        self.active_connections: Dict[str, Dict[str, WebSocket]] = {}

    async def connect(self, websocket: WebSocket, meeting_id: str, participant_id: str):
        await websocket.accept()
        if meeting_id not in self.active_connections:
            self.active_connections[meeting_id] = {}
        self.active_connections[meeting_id][participant_id] = websocket

    def disconnect(self, meeting_id: str, participant_id: str):
        if meeting_id in self.active_connections:
            if participant_id in self.active_connections[meeting_id]:
                del self.active_connections[meeting_id][participant_id]
            if not self.active_connections[meeting_id]:
                del self.active_connections[meeting_id]

    async def broadcast(self, meeting_id: str, message: dict, exclude_participant_id: str = None):
        if meeting_id in self.active_connections:
            for pid, connection in self.active_connections[meeting_id].items():
                if pid != exclude_participant_id:
                    await connection.send_json(message)

    async def send_personal_message(self, message: dict, meeting_id: str, target_participant_id: str):
        if meeting_id in self.active_connections:
            if target_participant_id in self.active_connections[meeting_id]:
                await self.active_connections[meeting_id][target_participant_id].send_json(message)

manager = ConnectionManager()

@router.websocket("/ws/meeting/{meeting_id}")
async def websocket_endpoint(websocket: WebSocket, meeting_id: str, participant_id: str):
    await manager.connect(websocket, meeting_id, participant_id)
    
    # Notify others that this participant joined so they can initiate an offer
    await manager.broadcast(
        meeting_id,
        {
            "type": "user-joined",
            "sender_id": participant_id,
        },
        exclude_participant_id=participant_id
    )

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")
            target_id = message.get("target_id")
            
            # Forward peer-to-peer signaling messages directly to the target
            if msg_type in ["offer", "answer", "ice-candidate"] and target_id:
                message["sender_id"] = participant_id
                await manager.send_personal_message(message, meeting_id, str(target_id))
                
    except WebSocketDisconnect:
        manager.disconnect(meeting_id, participant_id)
        # Notify others that this participant disconnected
        await manager.broadcast(
            meeting_id,
            {
                "type": "user-left",
                "sender_id": participant_id,
            },
            exclude_participant_id=participant_id
        )
