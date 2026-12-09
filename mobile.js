
const locationBtn = document.getElementById("locationBtn");
const sosBtn = document.getElementById("sosBtn");
const locationStatus = document.getElementById("locationStatus");
const coordinates = document.getElementById("coordinates");
const form = document.getElementById("sosForm");

// ESP32 Bluetooth configuration
const SERVICE_UUID = "12345678-1234-1234-1234-123456789000";
const CHARACTERISTIC_UUID = "12345678-1234-1234-1234-123456789001";

let userLocation = null;
let bleDevice = null;
let bleCharacteristic = null;

// Create Bluetooth controls without changing HTML
const connectBtn = document.createElement("button");
connectBtn.type = "button";
connectBtn.className = "location-btn";
connectBtn.textContent = "CONNECT TO ESP32";

const bleStatus = document.createElement("div");
bleStatus.className = "location-status";
bleStatus.textContent = "Bluetooth not connected.";

locationBtn.insertAdjacentElement("afterend", connectBtn);
connectBtn.insertAdjacentElement("afterend", bleStatus);

// CONNECT TO ESP32
connectBtn.addEventListener("click", async function () {

    if (!navigator.bluetooth) {
        bleStatus.textContent =
            "Web Bluetooth is not supported in this browser.";
        return;
    }

    try {
        connectBtn.disabled = true;
        bleStatus.textContent = "Searching for RESQ-LINK ESP32...";

        bleDevice = await navigator.bluetooth.requestDevice({
            filters: [{ services: [SERVICE_UUID] }]
        });

        bleStatus.textContent = "Connecting to ESP32...";

        const server = await bleDevice.gatt.connect();

        const service = await server.getPrimaryService(SERVICE_UUID);

        bleCharacteristic =
            await service.getCharacteristic(CHARACTERISTIC_UUID);

        // Send a short test message (fits in the default BLE packet)
        const testMessage = new TextEncoder().encode(
            "BLE_TEST_FROM_PHONE"
        );

        if (bleCharacteristic.writeValueWithResponse) {
            await bleCharacteristic.writeValueWithResponse(testMessage);
        } else {
            await bleCharacteristic.writeValue(testMessage);
        }

        bleStatus.textContent =
            "Connected! Test message sent to ESP32.";

        connectBtn.textContent = "ESP32 CONNECTED";

    } catch (error) {

        console.error("Bluetooth error:", error);

        bleStatus.textContent =
            "Bluetooth connection failed: " + error.message;

        connectBtn.disabled = false;
    }
});

// Handle Bluetooth disconnection
function handleDisconnect() {
    bleCharacteristic = null;
    connectBtn.disabled = false;
    connectBtn.textContent = "CONNECT TO ESP32";
    bleStatus.textContent = "ESP32 disconnected.";
}

if (navigator.bluetooth) {
    // Device is assigned after selection in the connection handler.
}

// GET PHONE GPS LOCATION
locationBtn.addEventListener("click", function () {

    if (!navigator.geolocation) {
        locationStatus.textContent =
            "GPS location is not supported by this browser.";
        return;
    }

    locationBtn.disabled = true;
    locationStatus.textContent = "Getting your location...";

    navigator.geolocation.getCurrentPosition(

        function (position) {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            const accuracy = position.coords.accuracy;

            userLocation = {
                latitude: latitude,
                longitude: longitude,
                accuracy: accuracy
            };

            coordinates.innerHTML =
                "Latitude: " + latitude.toFixed(6) +
                "<br>Longitude: " + longitude.toFixed(6) +
                "<br>Accuracy: " + Math.round(accuracy) + " metres";

            locationStatus.textContent =
                "Location captured successfully.";

            locationBtn.textContent = "LOCATION UPDATED";

            sosBtn.disabled = false;
            locationBtn.disabled = false;
        },

        function (error) {

            let message = "Unable to obtain location.";

            if (error.code === 1) {
                message = "Location permission denied.";
            } else if (error.code === 2) {
                message = "Location information unavailable.";
            } else if (error.code === 3) {
                message = "Location request timed out.";
            }

            locationStatus.textContent = message;
            locationBtn.disabled = false;
        },

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }
    );
});

// PREPARE SOS REQUEST
form.addEventListener("submit", function (event) {

    event.preventDefault();

    if (!userLocation) {
        alert("Please capture your GPS location first.");
        return;
    }

    if (!bleCharacteristic) {
        alert("Please connect to ESP32 using Bluetooth first.");
        return;
    }

    alert("Bluetooth test is complete. Full SOS transmission will be enabled in the next step.");

});

// Register service worker once
if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => console.log("RESQ-LINK app ready"))
            .catch(error => console.error("Service Worker Error:", error));
    });
}
