const searchBtn = document.getElementById('searchBtn');
const cityInput = document.getElementById('cityInput');

// Initialize Lucide Icons
lucide.createIcons();

// 1. Auto-fetch location weather on page load
window.onload = () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
            () => console.log("User denied location access")
        );
    }
};

async function fetchByCoords(lat, lon) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
        const data = await res.json();
        const city = data.address.city || data.address.town || data.address.village;
        getWeatherData(city);
    } catch (err) {
        console.error("Reverse geocoding failed", err);
    }
}

async function getWeatherData(providedCity) {
    const city = providedCity || cityInput.value.trim();
    if (!city) return;

    toggleLoading(true);

    try {
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${city}&format=json&limit=1`);
        const geoData = await geoRes.json();
        if (!geoData[0]) { alert("City not found"); return; }

        const { lat, lon, display_name } = geoData[0];
        const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&hourly=relative_humidity_2m,visibility,surface_pressure&timezone=auto`;
        
        const wRes = await fetch(wUrl);
        const data = await wRes.json();

        updateUI(data, display_name.split(',')[0]);
    } catch (error) {
        alert("Unable to fetch weather data.");
    } finally {
        toggleLoading(false);
    }
}

function updateUI(data, cityName) {
    document.getElementById('weatherContent').classList.remove('hidden');
    document.getElementById('welcomeMsg').classList.add('hidden');

    document.getElementById('cityName').innerText = cityName;
    document.getElementById('localTime').innerText = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', weekday: 'long' });
    document.getElementById('currTemp').innerText = Math.round(data.current_weather.temperature);
    
    const hourIdx = new Date().getHours();
    
    document.getElementById('humidityVal').innerText = data.hourly.relative_humidity_2m[hourIdx] + "%";
    document.getElementById('uvIndex').innerText = data.daily.uv_index_max[0];
    document.getElementById('visibility').innerText = (data.hourly.visibility[hourIdx] / 1000).toFixed(1) + " km";
    document.getElementById('pressure').innerText = Math.round(data.hourly.surface_pressure[hourIdx]) + " hPa";
    document.getElementById('maxTemp').innerText = Math.round(data.daily.temperature_2m_max[0]) + "°";
    document.getElementById('minTemp').innerText = Math.round(data.daily.temperature_2m_min[0]) + "°";
    document.getElementById('rainChance').innerText = data.daily.precipitation_probability_max[0] + "%";

    document.getElementById('weatherDesc').innerText = getWeatherDesc(data.current_weather.weathercode);
}

function getWeatherDesc(code) {
    const mapping = {
        0: "Clear Sky", 1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
        45: "Foggy", 51: "Drizzle", 61: "Rainy", 71: "Snowy", 95: "Thunderstorm"
    };
    return mapping[code] || "Cloudy";
}

function toggleLoading(isLoading) {
    document.getElementById('loading').classList.toggle('hidden', !isLoading);
}

searchBtn.addEventListener('click', () => getWeatherData());
cityInput.addEventListener('keypress', (e) => e.key === 'Enter' && getWeatherData());