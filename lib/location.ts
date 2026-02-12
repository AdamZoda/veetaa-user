
// Moroccan cities with approximate coordinates
export const MOROCCAN_CITIES = [
    { name: 'Casablanca', lat: 33.5731, lon: -7.5898 },
    { name: 'Fes', lat: 34.0181, lon: -5.0089 },
    { name: 'Marrakech', lat: 31.6295, lon: -7.9811 },
    { name: 'Tangier', lat: 35.7595, lon: -5.8347 },
    { name: 'Rabat', lat: 34.0209, lon: -6.8416 },
    { name: 'Agadir', lat: 30.4278, lon: -9.5981 },
    { name: 'Meknes', lat: 33.8869, lon: -5.5454 },
    { name: 'Oujda', lat: 34.6741, lon: -1.9086 },
    { name: 'Tetouan', lat: 35.5791, lon: -5.3675 },
    { name: 'Kenitra', lat: 34.2632, lon: -6.5898 },
    { name: 'Safi', lat: 32.2832, lon: -8.7669 },
    { name: 'El Jadida', lat: 33.2561, lon: -8.5092 },
    { name: 'Settat', lat: 32.9914, lon: -7.6219 },
    { name: 'Khouribga', lat: 32.8857, lon: -6.9065 },
    { name: 'Beni Mellal', lat: 32.3372, lon: -6.3498 },
    { name: 'Mohammedia', lat: 33.6866, lon: -7.3833 },
    { name: 'Ksar el-Kebir', lat: 35.0014, lon: -5.9089 },
];

export const findNearestCity = (lat: number, lon: number): string => {
    let nearest = MOROCCAN_CITIES[0];
    let minDistance = Infinity;

    MOROCCAN_CITIES.forEach(city => {
        const distance = Math.sqrt(Math.pow(city.lat - lat, 2) + Math.pow(city.lon - lon, 2));
        if (distance < minDistance) {
            minDistance = distance;
            nearest = city;
        }
    });

    return nearest.name;
};

export const getCityFromCoordinates = async (lat: number, lon: number): Promise<string> => {
    try {
        // Try using OpenStreetMap Nominatim (free, no API key needed)
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
            {
                headers: {
                    'User-Agent': 'Veetaa-Delivery-App'
                }
            }
        );

        if (response.ok) {
            const data = await response.json();
            // Extract city name from various possible fields
            const cityName = data.address?.city ||
                data.address?.town ||
                data.address?.village ||
                data.address?.municipality ||
                data.address?.state ||
                findNearestCity(lat, lon);

            return cityName;
        }
    } catch (error) {
        console.error('Reverse geocoding failed:', error);
    }

    // Fallback to nearest city from list
    return findNearestCity(lat, lon);
};

// Kenitra Center Coordinates (Approx. near Train Station / Center)
export const KENITRA_CENTER = { lat: 34.26101, lon: -6.5802 };
export const MAX_DELIVERY_RADIUS_KM = 25; // Covers Mehdia, Sidi Taibi, etc.

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
};

function deg2rad(deg: number) {
    return deg * (Math.PI / 180);
}

export const isLocationServiceable = (lat: number, lon: number): boolean => {
    if (!lat || !lon) return false;
    const distance = calculateDistance(lat, lon, KENITRA_CENTER.lat, KENITRA_CENTER.lon);
    return distance <= MAX_DELIVERY_RADIUS_KM;
};
