const bilde = document.getElementById("bilde");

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

let targetX = 0;
let targetY = 0;
let currentX = 0;
let currentY = 0;

function nyDestinasjon() {
    targetX = Math.random() * (window.innerWidth - bilde.clientWidth);
    targetY = Math.random() * (window.innerHeight - bilde.clientHeight);
}

function flyttSmooth() {
    const speed = 0.05;

    currentX += (targetX - currentX) * speed;
    currentY += (targetY - currentY) * speed;

    bilde.style.left = currentX + "px";
    bilde.style.top = currentY + "px";

    requestAnimationFrame(flyttSmooth);
}

function tilfeldigBakgrunn() {
    const farge1 = farger[Math.floor(Math.random() * farger.length)];
    const farge2 = farger[Math.floor(Math.random() * farger.length)];

    document.body.style.background = `linear-gradient(45deg, ${farge1}, ${farge2})`;
}

// Endre bakgrunn hver 5 sekund
setInterval(tilfeldigBakgrunn, 5000);

// Flytt til ny destinasjon hver 2 sekund
setInterval(nyDestinasjon, 2000);

// Start
window.onload = () => {
    nyDestinasjon();
    flyttSmooth();
    tilfeldigBakgrunn();
};