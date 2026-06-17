import mqtt, { MqttClient } from 'mqtt'

const BROKER = process.env.MQTT_BROKER_URL ?? 'mqtt://localhost:1883'

export const TOPIC_CMD    = 'labsync/gateway/command'
export const TOPIC_STATUS = 'labsync/gateway/status'
export const TOPIC_IR1    = 'labsync/sensor/ir1'
export const TOPIC_IR2    = 'labsync/sensor/ir2'

export interface GatewayState {
  status:      'locked' | 'unlocked' | 'online' | 'unknown'
  ir1:         'blocked' | 'clear' | 'unknown'
  ir2:         'blocked' | 'clear' | 'unknown'
  lastUpdated: string | null
}

const globalForMqtt = globalThis as unknown as {
  _mqttClient:   MqttClient | undefined
  _gatewayState: GatewayState
}

if (!globalForMqtt._gatewayState) {
  globalForMqtt._gatewayState = {
    status:      'unknown',
    ir1:         'unknown',
    ir2:         'unknown',
    lastUpdated: null,
  }
}

function createClient(): MqttClient {
  const client = mqtt.connect(BROKER, {
    clientId:        `labsync_server_${Math.random().toString(16).slice(2, 8)}`,
    clean:           true,
    reconnectPeriod: 3000,
    connectTimeout:  5000,
  })

  client.on('connect', () => {
    console.log('[MQTT] Connected to', BROKER)
    client.subscribe([TOPIC_STATUS, TOPIC_IR1, TOPIC_IR2], (err: Error | null) => {
      if (err) console.error('[MQTT] Subscribe error:', err.message)
    })
  })

  client.on('message', (topic: string, payload: Buffer) => {
    const msg   = payload.toString()
    const state = globalForMqtt._gatewayState
    if (topic === TOPIC_STATUS) state.status = msg as GatewayState['status']
    if (topic === TOPIC_IR1)    state.ir1    = msg as GatewayState['ir1']
    if (topic === TOPIC_IR2)    state.ir2    = msg as GatewayState['ir2']
    state.lastUpdated = new Date().toISOString()
    console.log(`[MQTT] ${topic}: ${msg}`)
  })

  client.on('error',        (err: Error) => console.error('[MQTT] Error:', err.message))
  client.on('reconnect',    ()    => console.warn('[MQTT] Reconnecting...'))
  client.on('offline',      ()    => console.warn('[MQTT] Offline'))

  return client
}

export function getMqttClient(): MqttClient {
  if (!globalForMqtt._mqttClient) {
    globalForMqtt._mqttClient = createClient()
  }
  return globalForMqtt._mqttClient
}

export function getGatewayState(): GatewayState {
  getMqttClient()
  return { ...globalForMqtt._gatewayState }
}

export function publishCommand(command: 'lock' | 'unlock'): Promise<void> {
  return new Promise((resolve, reject) => {
    getMqttClient().publish(TOPIC_CMD, command, { qos: 1, retain: false }, (err?: Error) => {
      if (err) reject(err)
      else resolve()
    })
  })
}
