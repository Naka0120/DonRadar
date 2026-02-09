let allSongs = [];
let chart;

// Colors for the radar chart elements
const RADAR_COLORS = {
    'technics': '#FF5252', // Red Accent
    'notes': '#FF4081',    // Pink Accent
    'peak': '#FFAB40',     // Orange Accent
    'hs': '#E040FB',       // Purple Accent
    'bpm': '#64FFDA',      // Teal Accent
    'chord': '#C6FF00',     // Lime Accent
};

// Chart Global Defaults for Dark Mode
Chart.defaults.color = '#e0e0e0';
Chart.defaults.borderColor = '#333';
// Chart.defaults.scale is undefined in v3/v4 for this usage
// We will set these in the chart options instead

document.addEventListener('DOMContentLoaded', async () => {
    await fetchData();
    initChart();
    renderList('title'); // Default sort

    // Sort listener
    document.getElementById('sort-select').addEventListener('change', (e) => {
        renderList(e.target.value);
    });

    // Search listener
    document.getElementById('search-input').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        renderList(document.getElementById('sort-select').value, term);
    });
});

async function fetchData() {
    try {
        console.log("Fetching data from data.json...");
        const response = await fetch('./static/data.json');
        const data = await response.json();
        console.log("Data fetched:", data);
        allSongs = data.songs.map(song => {
            // Calculate Total Strength
            song.total_strength = (song.notes + song.peak + song.technics + song.bpm + song.hs + song.chord);
            return song;
        });
        console.log("All songs loaded:", allSongs.length);
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

function initChart() {
    const ctx = document.getElementById('radar-chart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'radar',
        data: {
            // Requested Order: NOTES (North), PEAK, TECHNICS, BPM, HS, CHORD
            labels: ['NOTES', 'PEAK', 'TECHNICS', 'BPM', 'HS', 'CHORD'],
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    min: 0,
                    max: 100, // Normalized score
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    angleLines: {
                        color: 'rgba(255, 255, 255, 0.2)'
                    },
                    pointLabels: {
                        color: '#e0e0e0',
                        font: {
                            size: 14
                        }
                    },
                    ticks: {
                        backdropColor: 'transparent',
                        color: '#999'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false // Hide legend as we show big title
                }
            }
        }
    });
}

function determineColor(song) {
    const stats = {
        'chord': song.chord,
        'notes': song.notes,
        'peak': song.peak,
        'hs': song.hs,
        'bpm': song.bpm,
        'technics': song.technics
    };

    let maxKey = 'technics';
    let maxVal = -1;

    for (const [key, val] of Object.entries(stats)) {
        if (val > maxVal) {
            maxVal = val;
            maxKey = key;
        }
    }

    const baseColor = RADAR_COLORS[maxKey];
    // Convert hex to rgba for background
    // Simple heuristic or use a library, but here we can just set opacity if it's hex
    // Let's just return the hex and handle opacity in dataset
    return baseColor;
}

// Helper to add alpha to hex
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function updateChart(song) {
    const colorHex = determineColor(song);
    const bgColor = hexToRgba(colorHex, 0.4); // 40% opacity
    const borderColor = colorHex;

    chart.data.datasets = [{
        label: song.title,
        // Order: NOTES, PEAK, TECHNICS, BPM, HS, CHORD
        data: [song.notes, song.peak, song.technics, song.bpm, song.hs, song.chord],
        backgroundColor: bgColor,
        borderColor: borderColor,
        pointBackgroundColor: borderColor,
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: borderColor,
        borderWidth: 3
    }];
    chart.update();
}

function renderList(sortKey, searchTerm = '') {
    const container = document.getElementById('song-list-container');
    container.innerHTML = '';

    let filteredSongs = allSongs.filter(song => song.title.toLowerCase().includes(searchTerm));

    // Sort
    filteredSongs.sort((a, b) => {
        if (sortKey === 'title') return a.title.localeCompare(b.title);
        return b[sortKey] - a[sortKey]; // Descending for stats (total_strength works here too)
    });

    filteredSongs.forEach(song => {
        const div = document.createElement('div');
        div.className = 'song-item';
        // Highlight sort metric if not title
        let subText = `Notes: ${song.total_notes}`;
        if (sortKey === 'total_strength') {
            subText = `Total Strength: ${song.total_strength.toFixed(2)}`;
        } else if (sortKey !== 'title' && sortKey !== 'total_notes') {
            subText = `${sortKey.toUpperCase()}: ${song[sortKey]}`;
        }

        div.innerHTML = `
            <span class="song-title">${song.title}</span>
            <span class="song-subtitle">${subText}</span>
        `;

        div.onclick = () => {
            // Remove selected class from others
            document.querySelectorAll('.song-item').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');

            updateChart(song);
            updateDetails(song);
        };

        container.appendChild(div);
    });
}

function updateDetails(song) {
    const container = document.getElementById('song-details');
    const colorHex = determineColor(song);

    container.innerHTML = `
        <h1 class="main-title" style="color: ${colorHex}">${song.title}</h1>
        
        <div class="details-grid">
            <div class="detail-item" style="border-color: ${RADAR_COLORS.chord}">
                <div class="detail-label">CHORD</div>
                <div class="detail-value">${song.chord}</div>
            </div>
             <div class="detail-item" style="border-color: ${RADAR_COLORS.notes}">
                <div class="detail-label">NOTES</div>
                <div class="detail-value">${song.notes}</div>
            </div>
             <div class="detail-item" style="border-color: ${RADAR_COLORS.peak}">
                <div class="detail-label">PEAK</div>
                <div class="detail-value">${song.peak}</div>
            </div>
             <div class="detail-item" style="border-color: ${RADAR_COLORS.hs}">
                <div class="detail-label">HS (Speed)</div>
                <div class="detail-value">${song.hs}</div>
            </div>
             <div class="detail-item" style="border-color: ${RADAR_COLORS.bpm}">
                <div class="detail-label">BPM (Tempo)</div>
                <div class="detail-value">${song.bpm}</div>
            </div>
             <div class="detail-item" style="border-color: ${RADAR_COLORS.technics}">
                <div class="detail-label">TECHNICS</div>
                <div class="detail-value">${song.technics}</div>
            </div>
        </div>
        
        <div style="margin-top: 20px; display: flex; gap: 20px; flex-wrap: wrap;">
            <div class="detail-item">
                 <div class="detail-label">TOTAL NOTES</div>
                 <div class="detail-value">${song.total_notes}</div>
            </div>
             <div class="detail-item">
                 <div class="detail-label">RENDA (Sec)</div>
                 <div class="detail-value">${song.renda}s</div>
            </div>
            <div class="detail-item">
                 <div class="detail-label">BALLOON</div>
                 <div class="detail-value">${song.balloon}</div>
            </div>
             <div class="detail-item">
                 <div class="detail-label">DON / KATSU</div>
                 <div class="detail-value">${song.don} / ${song.katsu}</div>
            </div>
        </div>
    `;
}
