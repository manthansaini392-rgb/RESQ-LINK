
const locationBtn = document.getElementById("locationBtn");
const sosBtn = document.getElementById("sosBtn");
const locationStatus = document.getElementById("locationStatus");
const coordinates = document.getElementById("coordinates");
const form = document.getElementById("sosForm");

let userLocation = null;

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

// RAISE SOS REQUEST

form.addEventListener("submit", function (event) {

    event.preventDefault();

    if (!userLocation) {
        alert("Please capture your GPS location first.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to prepare an emergency SOS request?"
    );

    if (!confirmed) {
        return;
    }

    const sosData = {

        sos_id: "SOS-" + Date.now(),

        name: document.getElementById("name").value.trim(),

        phone: document.getElementById("phone").value.trim(),

        latitude: userLocation.latitude,

        longitude: userLocation.longitude,

        accuracy_metres: userLocation.accuracy,

        disaster: document.getElementById("disaster").value,

        people_trapped: Number(
            document.getElementById("people").value
        ),

        medical_assistance:
            document.getElementById("medical").value,

        timestamp: new Date().toISOString(),

        status: "NEW"

    };

    console.log("SOS RECORD:", sosData);

    const mapURL =
        "https://www.google.com/maps?q=" +
        sosData.latitude + "," + sosData.longitude;

    document.getElementById("result").hidden = false;

    document.getElementById("resultMessage").textContent =
        "Emergency request prepared. ID: " + sosData.sos_id +
        ". Person: " + sosData.name +
        ". Disaster: " + sosData.disaster +
        ". People trapped: " + sosData.people_trapped;

    document.getElementById("mapLink").href = mapURL;

    document.getElementById("result").scrollIntoView({
        behavior: "smooth"
    });

    sosBtn.textContent = "SOS REQUEST PREPARED";
    sosBtn.disabled = true;

});
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => console.log("RESQ-LINK app ready"))
            .catch(error => console.error(error));
    });
}

// Register RESQ-LINK service worker

if ("serviceWorker" in navigator) {

    window.addEventListener("load", function() {

        navigator.serviceWorker.register("./service-worker.js")

            .then(function(registration) {
                console.log(
                    "RESQ-LINK App Ready:",
                    registration.scope
                );
            })

            .catch(function(error) {
                console.error(
                    "Service Worker Error:",
                    error
                );
            });

    });

}
