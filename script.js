// Weather Data Store (Mock Data for Default Cities - Fallback)
const defaultWeatherDatabase = {
    'New York': {
        current: {
            temp: 22,
            feelsLike: 24,
            humidity: 65,
            windSpeed: 12,
            condition: 'Partly Cloudy',
            visibility: 10,
            pressure: 1015,
            uvIndex: 5,
            sunrise: '6:45 AM',
            sunset: '7:30 PM',
            windDir: 'NW',
            precipitation: 0,
            chanceOfRain: 20
        },
        forecast: [
            { day: 'Monday', date: '2024-01-15', high: 24, low: 18, condition: 'Sunny' },
            { day: 'Tuesday', date: '2024-01-16', high: 22, low: 16, condition: 'Cloudy' },
            { day: 'Wednesday', date: '2024-01-17', high: 20, low: 15, condition: 'Rainy' },
            { day: 'Thursday', date: '2024-01-18', high: 19, low: 14, condition: 'Stormy' },
            { day: 'Friday', date: '2024-01-19', high: 21, low: 15, condition: 'Sunny' }
        ]
    },
    'London': {
        current: {
            temp: 15,
            feelsLike: 13,
            humidity: 78,
            windSpeed: 18,
            condition: 'Rainy',
            visibility: 8,
            pressure: 1008,
            uvIndex: 2,
            sunrise: '7:15 AM',
            sunset: '5:45 PM',
            windDir: 'SW',
            precipitation: 5.2,
            chanceOfRain: 80
        },
        forecast: [
            { day: 'Monday', date: '2024-01-15', high: 16, low: 10, condition: 'Rainy' },
            { day: 'Tuesday', date: '2024-01-16', high: 14, low: 9, condition: 'Cloudy' },
            { day: 'Wednesday', date: '2024-01-17', high: 13, low: 8, condition: 'Rainy' },
            { day: 'Thursday', date: '2024-01-18', high: 12, low: 7, condition: 'Stormy' },
            { day: 'Friday', date: '2024-01-19', high: 15, low: 9, condition: 'Cloudy' }
        ]
    }
};

// Store for dynamically generated cities
let weatherDatabase = { ...defaultWeatherDatabase };

// Weather Icon Mapping
const weatherIcons = {
    'Sunny': 'fa-sun',
    'Clear': 'fa-sun',
    'Cloudy': 'fa-cloud',
    'Overcast': 'fa-cloud',
    'Partly cloudy': 'fa-cloud-sun',
    'Rainy': 'fa-cloud-rain',
    'Light rain': 'fa-cloud-rain',
    'Heavy rain': 'fa-cloud-showers-heavy',
    'Stormy': 'fa-bolt',
    'Thunderstorm': 'fa-bolt',
    'Snowy': 'fa-snowflake',
    'Light snow': 'fa-snowflake',
    'Heavy snow': 'fa-snowflake',
    'Mist': 'fa-smog',
    'Fog': 'fa-smog',
    'Partly Cloudy': 'fa-cloud-sun'
};

// Map Open-Meteo weather codes to conditions
function getWeatherCondition(code) {
    const weatherCodes = {
        0: 'Clear',
        1: 'Partly cloudy',
        2: 'Cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Fog',
        51: 'Light rain',
        53: 'Rainy',
        55: 'Heavy rain',
        61: 'Light rain',
        63: 'Rainy',
        65: 'Heavy rain',
        71: 'Light snow',
        73: 'Snowy',
        75: 'Heavy snow',
        77: 'Snowy',
        80: 'Rainy',
        81: 'Rainy',
        82: 'Heavy rain',
        85: 'Light snow',
        86: 'Snowy',
        95: 'Thunderstorm',
        96: 'Stormy',
        99: 'Stormy'
    };
    return weatherCodes[code] || 'Cloudy';
}

// Get wind direction from degrees
function getWindDirection(degrees) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(degrees / 45) % 8;
    return directions[index];
}

// Convert Unix timestamp to time string
function convertTimestamp(timestamp, timezone) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        timeZone: timezone 
    });
}

// Convert Unix timestamp to day name
function getDayName(timestamp, timezone) {
    const date = new Date(timestamp * 1000);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
}

// Geocoding function to get coordinates from city name
async function getCoordinates(cityName) {
    try {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`
        );
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            return {
                lat: data.results[0].latitude,
                lon: data.results[0].longitude,
                name: data.results[0].name,
                country: data.results[0].country || ''
            };
        }
        return null;
    } catch (error) {
        console.error('Geocoding error:', error);
        return null;
    }
}

// Fetch weather data from Open-Meteo API
async function fetchWeatherData(city) {
    try {
        // First, get coordinates for the city
        const geoData = await getCoordinates(city);
        
        if (!geoData) {
            throw new Error('City not found');
        }
        
        // Fetch current weather and forecast
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${geoData.lat}&longitude=${geoData.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant&timezone=auto`
        );
        
        if (!response.ok) {
            throw new Error('Weather data not available');
        }
        
        const data = await response.json();
        
        // Process current weather
        const current = {
            temp: Math.round(data.current.temperature_2m),
            feelsLike: Math.round(data.current.apparent_temperature),
            humidity: data.current.relative_humidity_2m,
            windSpeed: Math.round(data.current.wind_speed_10m),
            condition: getWeatherCondition(data.current.weather_code),
            visibility: 10, // Open-Meteo doesn't provide visibility in free tier
            pressure: Math.round(data.current.pressure_msl),
            uvIndex: 5, // UV index not in current, would need daily data
            sunrise: convertTimestamp(data.daily.sunrise[0], data.timezone),
            sunset: convertTimestamp(data.daily.sunset[0], data.timezone),
            windDir: getWindDirection(data.current.wind_direction_10m),
            precipitation: data.current.precipitation || 0,
            chanceOfRain: data.daily.precipitation_probability_max[0] || 0
        };
        
        // Process 5-day forecast
        const forecast = [];
        for (let i = 0; i < 5; i++) {
            forecast.push({
                day: getDayName(data.daily.time[i], data.timezone),
                date: data.daily.time[i],
                high: Math.round(data.daily.temperature_2m_max[i]),
                low: Math.round(data.daily.temperature_2m_min[i]),
                condition: getWeatherCondition(data.daily.weather_code[i])
            });
        }
        
        return {
            current: current,
            forecast: forecast,
            cityName: geoData.name,
            country: geoData.country
        };
        
    } catch (error) {
        console.error('Weather fetch error:', error);
        throw error;
    }
}

// Generate fallback weather data for any city
function generateWeatherData(city) {
    // Use city name to create a consistent but varied seed
    const seed = city.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    const weatherConditions = ['Sunny', 'Cloudy', 'Rainy', 'Stormy', 'Snowy', 'Partly Cloudy'];
    const windDirections = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    
    // Generate base temperature based on latitude simulation
    const baseTemp = Math.abs(seed % 50) - 10;
    
    // Generate random weather condition
    const conditionIndex = seed % weatherConditions.length;
    const condition = weatherConditions[conditionIndex];
    
    // Generate humidity based on condition
    let humidity;
    if (condition === 'Rainy' || condition === 'Stormy') {
        humidity = 70 + Math.abs((seed * 7) % 30);
    } else if (condition === 'Cloudy' || condition === 'Partly Cloudy') {
        humidity = 50 + Math.abs((seed * 5) % 30);
    } else if (condition === 'Snowy') {
        humidity = 80 + Math.abs((seed * 3) % 20);
    } else {
        humidity = 30 + Math.abs((seed * 11) % 40);
    }
    humidity = Math.min(humidity, 95);
    
    const windSpeed = 5 + Math.abs(seed % 25);
    const feelsLikeOffset = (seed % 5) - 2;
    const feelsLike = baseTemp + feelsLikeOffset;
    
    let visibility;
    if (condition === 'Snowy' || condition === 'Stormy') {
        visibility = 2 + Math.abs(seed % 6);
    } else if (condition === 'Rainy') {
        visibility = 5 + Math.abs(seed % 8);
    } else if (condition === 'Cloudy') {
        visibility = 8 + Math.abs(seed % 7);
    } else {
        visibility = 15 + Math.abs(seed % 8);
    }
    
    const pressure = 1000 + Math.abs(seed % 30);
    
    let uvIndex;
    if (condition === 'Sunny') {
        uvIndex = 6 + Math.abs(seed % 5);
    } else if (condition === 'Partly Cloudy') {
        uvIndex = 4 + Math.abs(seed % 4);
    } else if (condition === 'Cloudy') {
        uvIndex = 1 + Math.abs(seed % 3);
    } else {
        uvIndex = Math.abs(seed % 3);
    }
    
    const latitudeOffset = Math.abs(seed % 12);
    const sunriseHour = 5 + latitudeOffset;
    const sunsetHour = 17 + (12 - latitudeOffset);
    const sunrise = `${sunriseHour}:${String(Math.abs(seed * 13) % 60).padStart(2, '0')} AM`;
    const sunset = `${String(sunsetHour - 12).padStart(2, '0')}:${String(Math.abs(seed * 17) % 60).padStart(2, '0')} PM`;
    
    const windDir = windDirections[seed % windDirections.length];
    
    let precipitation = 0;
    let chanceOfRain = 0;
    if (condition === 'Rainy' || condition === 'Stormy') {
        precipitation = (seed % 15) + 1;
        chanceOfRain = 60 + Math.abs(seed % 40);
    } else if (condition === 'Snowy') {
        precipitation = (seed % 8) + 0.5;
        chanceOfRain = 50 + Math.abs(seed % 40);
    } else if (condition === 'Cloudy') {
        precipitation = (seed % 3) * 0.2;
        chanceOfRain = 20 + Math.abs(seed % 30);
    }
    precipitation = Math.round(precipitation * 10) / 10;
    chanceOfRain = Math.min(chanceOfRain, 95);
    
    const forecast = [];
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = new Date();
    
    for (let i = 0; i < 5; i++) {
        const forecastDate = new Date(today);
        forecastDate.setDate(today.getDate() + i);
        
        const daySeed = seed + i * 100;
        const dayConditionIndex = daySeed % weatherConditions.length;
        const dayCondition = weatherConditions[dayConditionIndex];
        
        const dayHigh = baseTemp + 3 + Math.abs(daySeed % 8);
        const dayLow = baseTemp - 3 - Math.abs(daySeed % 6);
        
        forecast.push({
            day: days[forecastDate.getDay()],
            date: forecastDate.toISOString().split('T')[0],
            high: dayHigh,
            low: dayLow,
            condition: dayCondition
        });
    }
    
    return {
        current: {
            temp: baseTemp,
            feelsLike: feelsLike,
            humidity: humidity,
            windSpeed: windSpeed,
            condition: condition,
            visibility: visibility,
            pressure: pressure,
            uvIndex: uvIndex,
            sunrise: sunrise,
            sunset: sunset,
            windDir: windDir,
            precipitation: precipitation,
            chanceOfRain: chanceOfRain
        },
        forecast: forecast
    };
}

// DOM Elements
const elements = {
    weatherApp: document.getElementById('weatherApp'),
    weatherBackground: document.getElementById('weatherBackground'),
    citySearch: document.getElementById('citySearch'),
    searchBtn: document.getElementById('searchBtn'),
    searchSuggestions: document.getElementById('searchSuggestions'),
    temperature: document.getElementById('temperature'),
    weatherCondition: document.getElementById('weatherCondition'),
    cityName: document.getElementById('cityName'),
    weatherIcon: document.getElementById('weatherIcon'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    feelsLike: document.getElementById('feelsLike'),
    visibility: document.getElementById('visibility'),
    forecastContainer: document.getElementById('forecastContainer'),
    sunrise: document.getElementById('sunrise'),
    sunset: document.getElementById('sunset'),
    uvIndex: document.getElementById('uvIndex'),
    pressure: document.getElementById('pressure'),
    viewDetailsBtn: document.getElementById('viewDetailsBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    darkModeToggle: document.getElementById('darkModeToggle'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    retryBtn: document.getElementById('retryBtn'),
    weatherModal: document.getElementById('weatherModal'),
    modalClose: document.getElementById('modalClose'),
    modalCityName: document.getElementById('modalCityName'),
    modalWeatherIcon: document.getElementById('modalWeatherIcon'),
    modalTemperature: document.getElementById('modalTemperature'),
    modalCondition: document.getElementById('modalCondition'),
    modalLastUpdated: document.getElementById('modalLastUpdated'),
    modalWindDir: document.getElementById('modalWindDir'),
    modalPrecipitation: document.getElementById('modalPrecipitation'),
    modalChanceRain: document.getElementById('modalChanceRain')
};

// Current State
let currentCity = 'New York';
let isDarkMode = false;
let currentWeatherData = null;
let useRealAPI = true; // Set to true to use real API

// Initialize App
function init() {
    loadWeatherData(currentCity);
    setupEventListeners();
}

// Setup Event Listeners
function setupEventListeners() {
    // Search Button Click
    elements.searchBtn.addEventListener('click', handleSearch);
    
    // Enter Key in Search
    elements.citySearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Search Input Focus - Show Suggestions
    elements.citySearch.addEventListener('focus', showCitySuggestions);
    
    // Search Input - Filter Suggestions
    elements.citySearch.addEventListener('input', filterCitySuggestions);
    
    // Click Outside - Hide Suggestions
    document.addEventListener('click', (e) => {
        if (!elements.searchSuggestions.contains(e.target) && e.target !== elements.citySearch) {
            elements.searchSuggestions.style.display = 'none';
        }
    });
    
    // Refresh Button
    elements.refreshBtn.addEventListener('click', () => {
        loadWeatherData(currentCity);
    });
    
    // Dark Mode Toggle
    elements.darkModeToggle.addEventListener('click', toggleDarkMode);
    
    // View Details Button
    elements.viewDetailsBtn.addEventListener('click', openModal);
    
    // Modal Close
    elements.modalClose.addEventListener('click', closeModal);
    
    // Modal Background Click
    elements.weatherModal.addEventListener('click', (e) => {
        if (e.target === elements.weatherModal) {
            closeModal();
        }
    });
    
    // Retry Button
    elements.retryBtn.addEventListener('click', () => {
        elements.errorMessage.classList.remove('active');
    });
}

// Handle Search
function handleSearch() {
    const searchValue = elements.citySearch.value.trim();
    if (searchValue) {
        loadWeatherData(searchValue);
        elements.searchSuggestions.style.display = 'none';
    }
}

// Show City Suggestions
function showCitySuggestions() {
    const cities = Object.keys(weatherDatabase);
    renderSuggestions(cities);
}

// Filter City Suggestions
function filterCitySuggestions() {
    const searchValue = elements.citySearch.value.toLowerCase();
    const cities = Object.keys(weatherDatabase).filter(city => 
        city.toLowerCase().includes(searchValue)
    );
    renderSuggestions(cities);
}

// Render Suggestions
function renderSuggestions(cities) {
    if (cities.length === 0) {
        elements.searchSuggestions.style.display = 'none';
        return;
    }
    
    elements.searchSuggestions.innerHTML = cities.map(city => 
        `<div class="suggestion-item" data-city="${city}">${city}</div>`
    ).join('');
    
    elements.searchSuggestions.style.display = 'block';
    
    // Add Click Listeners to Suggestions
    document.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
            elements.citySearch.value = item.dataset.city;
            loadWeatherData(item.dataset.city);
            elements.searchSuggestions.style.display = 'none';
        });
    });
}

// Load Weather Data
async function loadWeatherData(city) {
    showLoading();
    
    // Simulate minimum loading time for better UX
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const normalizedCity = city.charAt(0).toUpperCase() + city.slice(1).toLowerCase();
    
    try {
        let weatherData;
        
        if (useRealAPI) {
            // Try to fetch real weather data from Open-Meteo API
            weatherData = await fetchWeatherData(normalizedCity);
            currentCity = weatherData.cityName || normalizedCity;
        } else {
            // Use stored or generated data
            weatherData = weatherDatabase[normalizedCity];
            if (!weatherData) {
                weatherData = generateWeatherData(normalizedCity);
                weatherDatabase[normalizedCity] = weatherData;
            }
            currentCity = normalizedCity;
        }
        
        currentWeatherData = weatherData;
        updateUI(weatherData);
        hideError();
        
    } catch (error) {
        console.error('Error loading weather:', error);
        
        // Fallback to generated data if API fails
        try {
            let fallbackData = weatherDatabase[normalizedCity];
            if (!fallbackData) {
                fallbackData = generateWeatherData(normalizedCity);
                weatherDatabase[normalizedCity] = fallbackData;
            }
            currentWeatherData = fallbackData;
            currentCity = normalizedCity;
            updateUI(fallbackData);
            hideError();
        } catch (fallbackError) {
            showError(`Could not find weather for "${city}". Please try another city.`);
        }
    }
    
    hideLoading();
}

// Update UI with Weather Data
function updateUI(data) {
    const { current, forecast } = data;
    
    // Update Current Weather
    elements.temperature.textContent = `${current.temp}°`;
    elements.weatherCondition.textContent = current.condition;
    elements.cityName.textContent = currentCity;
    elements.humidity.textContent = `${current.humidity}%`;
    elements.windSpeed.textContent = `${current.windSpeed} km/h`;
    elements.feelsLike.textContent = `${current.feelsLike}°`;
    elements.visibility.textContent = `${current.visibility} km`;
    
    // Update Additional Info
    elements.sunrise.textContent = current.sunrise;
    elements.sunset.textContent = current.sunset;
    elements.uvIndex.textContent = current.uvIndex;
    elements.pressure.textContent = `${current.pressure} hPa`;
    
    // Update Weather Icon
    updateWeatherIcon(current.condition);
    
    // Update Background
    updateBackground(current.condition);
    
    // Update Forecast
    renderForecast(forecast);
    
    // Update Modal
    updateModalData();
}

// Update Weather Icon
function updateWeatherIcon(condition) {
    const iconClass = weatherIcons[condition] || 'fa-cloud';
    elements.weatherIcon.innerHTML = `<i class="fas ${iconClass}"></i>`;
    
    // Update icon animation class
    elements.weatherIcon.className = 'weather-icon';
    
    if (condition === 'Sunny' || condition === 'Clear') {
        elements.weatherIcon.classList.add('sunny');
    } else if (condition === 'Cloudy' || condition === 'Overcast' || condition === 'Partly cloudy') {
        elements.weatherIcon.classList.add('cloudy');
    } else if (condition === 'Rainy' || condition === 'Light rain' || condition === 'Heavy rain') {
        elements.weatherIcon.classList.add('rainy');
    } else if (condition === 'Stormy' || condition === 'Thunderstorm') {
        elements.weatherIcon.classList.add('stormy');
    } else if (condition === 'Snowy' || condition === 'Light snow' || condition === 'Heavy snow') {
        elements.weatherIcon.classList.add('snowy');
    }
}

// Update Background
function updateBackground(condition) {
    elements.weatherBackground.className = 'weather-background';
    
    if (condition === 'Sunny' || condition === 'Clear') {
        elements.weatherBackground.classList.add('sunny');
    } else if (condition === 'Cloudy' || condition === 'Overcast' || condition === 'Partly cloudy') {
        elements.weatherBackground.classList.add('cloudy');
    } else if (condition === 'Rainy' || condition === 'Light rain' || condition === 'Heavy rain') {
        elements.weatherBackground.classList.add('rainy');
    } else if (condition === 'Stormy' || condition === 'Thunderstorm') {
        elements.weatherBackground.classList.add('stormy');
    } else if (condition === 'Snowy' || condition === 'Light snow' || condition === 'Heavy snow') {
        elements.weatherBackground.classList.add('snowy');
    }
}

// Render Forecast
function renderForecast(forecast) {
    elements.forecastContainer.innerHTML = forecast.map((day, index) => {
        const iconClass = weatherIcons[day.condition] || 'fa-cloud';
        
        return `
            <div class="forecast-card" style="animation-delay: ${0.5 + index * 0.1}s">
                <p class="forecast-date">${day.day}</p>
                <div class="forecast-icon">
                    <i class="fas ${iconClass}"></i>
                </div>
                <div class="forecast-temp">
                    <span class="temp-high">${day.high}°</span>
                    <span class="temp-low">${day.low}°</span>
                </div>
                <p class="forecast-condition">${day.condition}</p>
            </div>
        `;
    }).join('');
}

// Update Modal Data
function updateModalData() {
    if (!currentWeatherData) return;
    
    const { current } = currentWeatherData;
    
    elements.modalCityName.textContent = `${currentCity} - Detailed Weather`;
    elements.modalTemperature.textContent = `${current.temp}°`;
    elements.modalCondition.textContent = current.condition;
    elements.modalLastUpdated.textContent = new Date().toLocaleTimeString();
    elements.modalWindDir.textContent = current.windDir;
    elements.modalPrecipitation.textContent = `${current.precipitation} mm`;
    elements.modalChanceRain.textContent = `${current.chanceOfRain}%`;
    
    // Update Modal Icon
    const iconClass = weatherIcons[current.condition] || 'fa-cloud';
    elements.modalWeatherIcon.innerHTML = `<i class="fas ${iconClass}"></i>`;
}

// Toggle Dark Mode
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    
    if (isDarkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
        elements.darkModeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        document.documentElement.removeAttribute('data-theme');
        elements.darkModeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// Open Modal
function openModal() {
    elements.weatherModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close Modal
function closeModal() {
    elements.weatherModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Show Loading
function showLoading() {
    elements.loadingOverlay.classList.add('active');
}

// Hide Loading
function hideLoading() {
    elements.loadingOverlay.classList.remove('active');
}

// Show Error
function showError(message) {
    elements.errorText.textContent = message;
    elements.errorMessage.classList.add('active');
}

// Hide Error
function hideError() {
    elements.errorMessage.classList.remove('active');
}

// Initialize App on DOM Load
document.addEventListener('DOMContentLoaded', init);

