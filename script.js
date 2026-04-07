const bilde1 = document.getElementById("bilde1");
const bilde2 = document.getElementById("bilde2");

const farger = [
    "#FF5733",
    "#33FF57",
    "#3357FF",
    "#FF33A8",
    "#A833FF",
    "#33FFF3",
    "#FFC733",
    "#8DFF33"
];

function nyDestinasjon(bilde) {
    const x = Math.random() * (window.innerWidth - bilde.clientWidth);
    const y = Math.random() * (window.innerHeight - bilde.clientHeight);
    bilde.style.left = x + "px";
    bilde.style.top = y + "px";
}

function tilfeldigBakgrunn() {
    const farge1 = farger[Math.floor(Math.random() * farger.length)];
    const farge2 = farger[Math.floor(Math.random() * farger.length)];

    document.body.style.background = `linear-gradient(45deg, ${farge1}, ${farge2})`;
}

// Endre bakgrunn hver 5 sekund
setInterval(tilfeldigBakgrunn, 5000);

// Flytt beide bilder til ny destinasjon hver 2 sekund
setInterval(() => {
    nyDestinasjon(bilde1);
    nyDestinasjon(bilde2);
}, 2000);

// Start
window.onload = () => {
    nyDestinasjon(bilde1);
    nyDestinasjon(bilde2);
    tilfeldigBakgrunn();
};