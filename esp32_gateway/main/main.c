// ============================================================
//  LabSync ESP32 Gateway Firmware
//  Hardware wiring:
//    IR Sensor 1    -> IO14
//    IR Sensor 2    -> IO15
//    74HC595 SER    -> IO16  (serial data)
//    74HC595 SHCP   -> IO2   (shift clock)
//    74HC595 STCP   -> IO4   (register/latch clock)
//
//  74HC595 output mapping (MSB-first shift → QA=bit0):
//    QB (bit1), QC (bit2)  -> MOSFET gate
//    QD (bit3), QF (bit5)  -> Red LEDs
//    QE (bit4), QG (bit6)  -> Green LEDs
//
//  MQTT topics:
//    labsync/gateway/command  <- "lock" | "unlock"
//    labsync/gateway/status   -> "locked" | "unlocked" | "online"
//    labsync/sensor/ir1       -> "blocked" | "clear"
//    labsync/sensor/ir2       -> "blocked" | "clear"
// ============================================================

#include <stdio.h>
#include <string.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/event_groups.h"
#include "driver/gpio.h"
#include "esp_log.h"
#include "esp_wifi.h"
#include "esp_event.h"
#include "esp_rom_sys.h"
#include "nvs_flash.h"
#include "mqtt_client.h"

// ── WiFi / MQTT config ──────────────────────────────────────
#define WIFI_SSID           "YOUR_SSID"
#define WIFI_PASS           "YOUR_PASSWORD"
#define MQTT_BROKER_URI     "mqtt://192.168.1.100:1883"

// ── GPIO pin definitions ────────────────────────────────────
#define PIN_IR1             14      // IR sensor 1
#define PIN_IR2             15      // IR sensor 2
#define PIN_SER             16      // 74HC595 serial data
#define PIN_SHCP            2       // 74HC595 shift clock
#define PIN_STCP            4       // 74HC595 register (latch) clock

// ── 74HC595 bit masks ───────────────────────────────────────
// MSB-first shift: last bit clocked in → QA (bit 0)
//                  first bit clocked in → QH (bit 7)
#define SR_QB               (1 << 1)    // MOSFET channel A
#define SR_QC               (1 << 2)    // MOSFET channel B
#define SR_QD               (1 << 3)    // Red  LED 1
#define SR_QE               (1 << 4)    // Green LED 1
#define SR_QF               (1 << 5)    // Red  LED 2
#define SR_QG               (1 << 6)    // Green LED 2

#define MASK_MOSFET         (SR_QB | SR_QC)         // 0x06
#define MASK_RED            (SR_QD | SR_QF)         // 0x28
#define MASK_GREEN          (SR_QE | SR_QG)         // 0x50

// Pre-built state bytes
#define SR_STATE_LOCKED     (MASK_RED)                          // 0x28
#define SR_STATE_UNLOCKED   (MASK_GREEN | MASK_MOSFET)          // 0x56
#define SR_STATE_ALL_OFF    (0x00)

// ── MQTT topics ─────────────────────────────────────────────
#define TOPIC_CMD           "labsync/gateway/command"
#define TOPIC_STATUS        "labsync/gateway/status"
#define TOPIC_IR1           "labsync/sensor/ir1"
#define TOPIC_IR2           "labsync/sensor/ir2"

// ── Timing ──────────────────────────────────────────────────
#define UNLOCK_DURATION_MS  5000    // Auto-relock after 5 s
#define WIFI_MAX_RETRIES    5

static const char *TAG = "LABSYNC_GW";

// ── State ───────────────────────────────────────────────────
static EventGroupHandle_t        s_wifi_event_group;
static esp_mqtt_client_handle_t  s_mqtt_client  = NULL;
static volatile bool             s_unlocked     = false;
static TickType_t                s_unlock_tick  = 0;
static volatile bool             s_ir1_flag     = false;
static volatile bool             s_ir2_flag     = false;

#define WIFI_CONNECTED_BIT  BIT0
#define WIFI_FAIL_BIT       BIT1

// ============================================================
//  74HC595 — shift register driver
// ============================================================

static void sr_write(uint8_t data)
{
    // Clock out 8 bits, MSB first
    for (int i = 7; i >= 0; i--) {
        gpio_set_level(PIN_SER, (data >> i) & 0x01);
        gpio_set_level(PIN_SHCP, 1);
        esp_rom_delay_us(1);
        gpio_set_level(PIN_SHCP, 0);
        esp_rom_delay_us(1);
    }
    // Latch into output register
    gpio_set_level(PIN_STCP, 1);
    esp_rom_delay_us(1);
    gpio_set_level(PIN_STCP, 0);
}

// ============================================================
//  IR sensor ISRs
// ============================================================

static void IRAM_ATTR ir1_isr_handler(void *arg)
{
    s_ir1_flag = true;
}

static void IRAM_ATTR ir2_isr_handler(void *arg)
{
    s_ir2_flag = true;
}

// ============================================================
//  MQTT helpers
// ============================================================

static void mqtt_pub(const char *topic, const char *payload)
{
    if (s_mqtt_client) {
        esp_mqtt_client_publish(s_mqtt_client, topic, payload, 0, 1, 0);
    }
}

// ============================================================
//  Lock / Unlock control
// ============================================================

static void do_lock(void)
{
    s_unlocked = false;
    sr_write(SR_STATE_LOCKED);
    mqtt_pub(TOPIC_STATUS, "locked");
    ESP_LOGI(TAG, "Door LOCKED — red LEDs ON, MOSFETs OFF");
}

static void do_unlock(void)
{
    s_unlocked    = true;
    s_unlock_tick = xTaskGetTickCount();
    sr_write(SR_STATE_UNLOCKED);
    mqtt_pub(TOPIC_STATUS, "unlocked");
    ESP_LOGI(TAG, "Door UNLOCKED — green LEDs ON, MOSFETs ON");
}

// ============================================================
//  MQTT event handler
// ============================================================

static void mqtt_event_handler(void *handler_args, esp_event_base_t base,
                                int32_t event_id, void *event_data)
{
    esp_mqtt_event_handle_t ev = (esp_mqtt_event_handle_t)event_data;

    switch ((esp_mqtt_event_id_t)event_id) {

        case MQTT_EVENT_CONNECTED:
            ESP_LOGI(TAG, "MQTT connected");
            esp_mqtt_client_subscribe(s_mqtt_client, TOPIC_CMD, 1);
            mqtt_pub(TOPIC_STATUS, "online");
            break;

        case MQTT_EVENT_DATA:
            ESP_LOGI(TAG, "MQTT [%.*s]: %.*s",
                     ev->topic_len, ev->topic,
                     ev->data_len, ev->data);

            if (strncmp(ev->topic, TOPIC_CMD, ev->topic_len) == 0) {
                if (strncmp(ev->data, "unlock", ev->data_len) == 0) {
                    do_unlock();
                } else if (strncmp(ev->data, "lock", ev->data_len) == 0) {
                    do_lock();
                }
            }
            break;

        case MQTT_EVENT_DISCONNECTED:
            ESP_LOGW(TAG, "MQTT disconnected, will retry...");
            break;

        case MQTT_EVENT_ERROR:
            ESP_LOGE(TAG, "MQTT error");
            break;

        default:
            break;
    }
}

// ============================================================
//  WiFi event handler
// ============================================================

static void wifi_event_handler(void *arg, esp_event_base_t event_base,
                                int32_t event_id, void *event_data)
{
    static int s_retry = 0;

    if (event_base == WIFI_EVENT && event_id == WIFI_EVENT_STA_START) {
        esp_wifi_connect();

    } else if (event_base == WIFI_EVENT &&
               event_id == WIFI_EVENT_STA_DISCONNECTED) {
        if (s_retry < WIFI_MAX_RETRIES) {
            esp_wifi_connect();
            s_retry++;
            ESP_LOGW(TAG, "WiFi retry %d/%d", s_retry, WIFI_MAX_RETRIES);
        } else {
            xEventGroupSetBits(s_wifi_event_group, WIFI_FAIL_BIT);
            ESP_LOGE(TAG, "WiFi connection failed");
        }

    } else if (event_base == IP_EVENT && event_id == IP_EVENT_STA_GOT_IP) {
        ip_event_got_ip_t *e = (ip_event_got_ip_t *)event_data;
        ESP_LOGI(TAG, "WiFi connected — IP: " IPSTR, IP2STR(&e->ip_info.ip));
        s_retry = 0;
        xEventGroupSetBits(s_wifi_event_group, WIFI_CONNECTED_BIT);
    }
}

// ============================================================
//  Initialization helpers
// ============================================================

static void gpio_init_all(void)
{
    // Shift register outputs: SER, SHCP, STCP
    gpio_config_t out_cfg = {
        .pin_bit_mask = (1ULL << PIN_SER)  |
                        (1ULL << PIN_SHCP) |
                        (1ULL << PIN_STCP),
        .mode         = GPIO_MODE_OUTPUT,
        .pull_up_en   = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type    = GPIO_INTR_DISABLE,
    };
    gpio_config(&out_cfg);

    // Ensure outputs start low (shift register idle, latch low)
    gpio_set_level(PIN_SER,  0);
    gpio_set_level(PIN_SHCP, 0);
    gpio_set_level(PIN_STCP, 0);

    // IR sensor inputs — internal pull-up, interrupt on any edge
    gpio_config_t in_cfg = {
        .pin_bit_mask = (1ULL << PIN_IR1) | (1ULL << PIN_IR2),
        .mode         = GPIO_MODE_INPUT,
        .pull_up_en   = GPIO_PULLUP_ENABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type    = GPIO_INTR_ANYEDGE,
    };
    gpio_config(&in_cfg);

    gpio_install_isr_service(0);
    gpio_isr_handler_add(PIN_IR1, ir1_isr_handler, NULL);
    gpio_isr_handler_add(PIN_IR2, ir2_isr_handler, NULL);
}

static void wifi_init_sta(void)
{
    s_wifi_event_group = xEventGroupCreate();

    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    esp_netif_create_default_wifi_sta();

    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));

    ESP_ERROR_CHECK(esp_event_handler_instance_register(
        WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(
        IP_EVENT, IP_EVENT_STA_GOT_IP, &wifi_event_handler, NULL, NULL));

    wifi_config_t wifi_cfg = {
        .sta = {
            .ssid               = WIFI_SSID,
            .password           = WIFI_PASS,
            .threshold.authmode = WIFI_AUTH_WPA2_PSK,
        },
    };
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &wifi_cfg));
    ESP_ERROR_CHECK(esp_wifi_start());

    ESP_LOGI(TAG, "Connecting to WiFi SSID: %s ...", WIFI_SSID);
    xEventGroupWaitBits(s_wifi_event_group,
                        WIFI_CONNECTED_BIT | WIFI_FAIL_BIT,
                        pdFALSE, pdFALSE, portMAX_DELAY);
}

static void mqtt_init(void)
{
    esp_mqtt_client_config_t mqtt_cfg = {
        .broker.address.uri = MQTT_BROKER_URI,
    };
    s_mqtt_client = esp_mqtt_client_init(&mqtt_cfg);
    esp_mqtt_client_register_event(s_mqtt_client, ESP_EVENT_ANY_ID,
                                   mqtt_event_handler, NULL);
    esp_mqtt_client_start(s_mqtt_client);
}

// ============================================================
//  app_main
// ============================================================

void app_main(void)
{
    ESP_LOGI(TAG, "LabSync Gateway v1.0 starting...");

    // NVS required by WiFi driver
    esp_err_t nvs_ret = nvs_flash_init();
    if (nvs_ret == ESP_ERR_NVS_NO_FREE_PAGES ||
        nvs_ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        nvs_ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(nvs_ret);

    // GPIOs
    gpio_init_all();

    // Boot into LOCKED state: red LEDs on, MOSFETs off
    sr_write(SR_STATE_LOCKED);
    ESP_LOGI(TAG, "Initial state: LOCKED");

    // Network
    wifi_init_sta();
    mqtt_init();

    ESP_LOGI(TAG, "Gateway ready. Waiting for commands...");

    // ── Main loop ──────────────────────────────────────────
    while (1) {

        // Auto-relock after UNLOCK_DURATION_MS
        if (s_unlocked) {
            TickType_t elapsed_ms =
                (xTaskGetTickCount() - s_unlock_tick) * portTICK_PERIOD_MS;
            if (elapsed_ms >= UNLOCK_DURATION_MS) {
                ESP_LOGI(TAG, "Unlock timeout — relocking");
                do_lock();
            }
        }

        // IR sensor 1 edge detected
        if (s_ir1_flag) {
            s_ir1_flag    = false;
            int level     = gpio_get_level(PIN_IR1);
            // IR sensors are active-low (beam break = LOW)
            const char *state = (level == 0) ? "blocked" : "clear";
            ESP_LOGI(TAG, "IR1 -> %s", state);
            mqtt_pub(TOPIC_IR1, state);
        }

        // IR sensor 2 edge detected
        if (s_ir2_flag) {
            s_ir2_flag    = false;
            int level     = gpio_get_level(PIN_IR2);
            const char *state = (level == 0) ? "blocked" : "clear";
            ESP_LOGI(TAG, "IR2 -> %s", state);
            mqtt_pub(TOPIC_IR2, state);
        }

        vTaskDelay(pdMS_TO_TICKS(50));
    }
}
