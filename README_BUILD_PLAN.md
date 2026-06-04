Labsync Build Plan (ESP32 gateway + backend)

- Backend scaffold:
- ESP32 gateway skeleton (to be replaced with real ESP-IDF project).
- MQTT broker via Docker (Mosquitto) for local development.
- Instructions:
- 1) Run docker-compose up -d to start broker and backend.
- 2) Run backend with npm install && npm run dev.
- 3) Implement ESP32 firmware and flash to devices.
