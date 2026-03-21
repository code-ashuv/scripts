const map = L.map('map').fitBounds([[24, -125], [49, -67]]); // Fit to continental USA

L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
}).addTo(map);

map.on('zoomend', function() {
    if (labelLayer) {
        if (map.getZoom() > 9) {
            if (!map.hasLayer(labelLayer)) map.addLayer(labelLayer);
        } else {
            if (map.hasLayer(labelLayer)) map.removeLayer(labelLayer);
        }
    }
});

let geojsonLayer;
let geojsonData;
let labelLayer;

fetch('data_sample.geojson')
    .then(response => response.json())
    .then(data => {
        geojsonData = data;
        populateFieldSelect(data);
        addGeoJSONLayer(data, null);
    });

function populateFieldSelect(data) {
    const select = document.getElementById('field-select');
    const properties = new Set();
    data.features.forEach(feature => {
        Object.keys(feature.properties).forEach(key => {
            if (key.startsWith('year')) {
                properties.add(key);
            }
        });
    });
    properties.forEach(prop => {
        const option = document.createElement('option');
        option.value = prop;
        option.textContent = prop;
        select.appendChild(option);
    });
}

function addGeoJSONLayer(data, field) {
    if (geojsonLayer) {
        map.removeLayer(geojsonLayer);
    }
    if (labelLayer) {
        map.removeLayer(labelLayer);
    }
    if (!field) {
        return; // Do not show geometry if no field selected
    }
    labelLayer = L.layerGroup();
    geojsonLayer = L.geoJSON(data, {
        style: function(feature) {
            const value = feature.properties[field];
            let fillColor = 'transparent';
            if (typeof value === 'number') {
                const min = Math.min(...data.features.map(f => f.properties[field]));
                const max = Math.max(...data.features.map(f => f.properties[field]));
                const scale = chroma.scale(['#FFEBEE', '#B71C1C']).domain([min, max]);
                fillColor = scale(value).hex();
            }
            return {
                color: 'transparent', // Thin hair boundary with no color
                weight: 0.5,
                fillColor: fillColor,
                fillOpacity: 0.7
            };
        },
        onEachFeature: function(feature, layer) {
            const center = layer.getBounds().getCenter();
            const value = feature.properties[field];
            const label = L.marker(center, {
                icon: L.divIcon({
                    html: value,
                    className: 'polygon-label',
                    iconSize: [40, 20],
                    iconAnchor: [20, 10]
                })
            });
            labelLayer.addLayer(label);
        }
    }).addTo(map);
    if (map.getZoom() > 9) {
        map.addLayer(labelLayer);
    }
}

document.getElementById('field-select').addEventListener('change', function() {
    const field = this.value;
    addGeoJSONLayer(geojsonData, field);
    document.getElementById('header-title').textContent = field || 'Satellite Map Viewer';
});