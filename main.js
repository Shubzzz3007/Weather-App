const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const weatherDisplay = document.getElementById('weather-display');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error-message');
const errorText = document.getElementById('error-text');

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchCoordinates(city);
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            fetchCoordinates(city);
        }
    }
});

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                fetchWeather(latitude, longitude, "Your Location");
            },
            (error) => {
                showError("Unable to retrieve your location.");
            }
        );
    } else {
        showError("Geolocation is not supported by your browser.");
    }
});

// Functions
async function fetchCoordinates(city) {
    showLoading();
    try {
        const response = await fetch(`${GEOCODING_API_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found.");
        }

        const { latitude, longitude, name, country } = data.results[0];
        fetchWeather(latitude, longitude, `${name}, ${country}`);
    } catch (error) {
        showError(error.message);
    }
}

async function fetchWeather(lat, lon, locationName) {
    try {
        const response = await fetch(`${WEATHER_API_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
        
        if (!response.ok) {
            throw new Error("Failed to fetch weather data.");
        }

        const data = await response.json();
        updateUI(data, locationName);
    } catch (error) {
        showError(error.message);
    }
}

function updateUI(data, locationName) {
    // Hide loading/error
    loadingDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
    weatherDisplay.classList.remove('hidden');

    // Current Weather
    const current = data.current;
    document.getElementById('city-name').textContent = locationName;
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('temperature').textContent = Math.round(current.temperature_2m);
    document.getElementById('wind-speed').textContent = `${current.wind_speed_10m} km/h`;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('feels-like').textContent = `${Math.round(current.apparent_temperature)}°`;
    
    const condition = getWeatherCondition(current.weather_code);
    document.getElementById('weather-condition').textContent = condition.label;
    
    // Update background based on weather/time (simple logic)
    // In a real app, we might change the gradient variables here
    
    // Forecast
    const daily = data.daily;
    const forecastContainer = document.getElementById('forecast-container');
    forecastContainer.innerHTML = '';

    for (let i = 1; i < 7; i++) { // Next 6 days
        if (!daily.time[i]) break;
        
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);
        const code = daily.weather_code[i];
        const icon = getWeatherCondition(code).icon;

        const item = document.createElement('div');
        item.className = 'forecast-item';
        item.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <span class="forecast-icon">${icon}</span>
            <span class="forecast-temp">${maxTemp}° / ${minTemp}°</span>
        `;
        forecastContainer.appendChild(item);
    }
}

function showLoading() {
    loadingDiv.classList.remove('hidden');
    weatherDisplay.classList.add('hidden');
    errorDiv.classList.add('hidden');
}

function showError(message) {
    loadingDiv.classList.add('hidden');
    weatherDisplay.classList.add('hidden');
    errorDiv.classList.remove('hidden');
    errorText.textContent = message;
}

// WMO Weather interpretation codes (https://open-meteo.com/en/docs)
function getWeatherCondition(code) {
    const codes = {
        0: { label: 'Clear sky', icon: '☀️' },
        1: { label: 'Mainly clear', icon: '🌤️' },
        2: { label: 'Partly cloudy', icon: '⛅' },
        3: { label: 'Overcast', icon: '☁️' },
        45: { label: 'Fog', icon: '🌫️' },
        48: { label: 'Depositing rime fog', icon: '🌫️' },
        51: { label: 'Light Drizzle', icon: '🌦️' },
        53: { label: 'Moderate Drizzle', icon: '🌦️' },
        55: { label: 'Dense Drizzle', icon: '🌧️' },
        61: { label: 'Slight Rain', icon: '🌧️' },
        63: { label: 'Moderate Rain', icon: '🌧️' },
        65: { label: 'Heavy Rain', icon: '🌧️' },
        71: { label: 'Slight Snow', icon: '🌨️' },
        73: { label: 'Moderate Snow', icon: '🌨️' },
        75: { label: 'Heavy Snow', icon: '❄️' },
        77: { label: 'Snow grains', icon: '❄️' },
        80: { label: 'Slight Rain Showers', icon: '🌦️' },
        81: { label: 'Moderate Rain Showers', icon: '🌧️' },
        82: { label: 'Violent Rain Showers', icon: '⛈️' },
        95: { label: 'Thunderstorm', icon: '⚡' },
        96: { label: 'Thunderstorm with hail', icon: '⛈️' },
        99: { label: 'Thunderstorm with heavy hail', icon: '⛈️' }
    };
    return codes[code] || { label: 'Unknown', icon: '❓' };
}
