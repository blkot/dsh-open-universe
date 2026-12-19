import M01 from "./cards/M01.webp";
import M02 from "./cards/M02.webp";
import M03 from "./cards/M03.webp";
import M04 from "./cards/M04.webp";
import M05 from "./cards/M05.webp";
import M06 from "./cards/M06.webp";
import M07 from "./cards/M07.webp";
import M08 from "./cards/M08.webp";
import T01 from "./cards/T01.webp";
import T02 from "./cards/T02.webp";
import T03 from "./cards/T03.webp";
import T04 from "./cards/T04.webp";
import T05 from "./cards/T05.webp";
import T06 from "./cards/T06.webp";
import T07 from "./cards/T07.webp";
import T08 from "./cards/T08.webp";
import D01 from "./cards/D01.webp";
import D02 from "./cards/D02.webp";
import D03 from "./cards/D03.webp";
import D04 from "./cards/D04.webp";
import D05 from "./cards/D05.webp";
import D06 from "./cards/D06.webp";
import D07 from "./cards/D07.webp";
import D08 from "./cards/D08.webp";
export const images = {
  M01,
  M02,
  M03,
  M04,
  M05,
  M06,
  M07,
  M08,
  T01,
  T02,
  T03,
  T04,
  T05,
  T06,
  T07,
  T08,
  D01,
  D02,
  D03,
  D04,
  D05,
  D06,
  D07,
  D08,
};

export async function loadArt(cards) {
  return Promise.all(
    cards.map(async ({ id }) => {
      const img = new Image();
      img.src = images[id];
      await img.decode();
      return img;
    }),
  );
}

export function drawPrint(report, user, image, i, c, w, h) {
  c.clearRect(0, 0, w, h);
  c.drawImage(image, 0, 0, w, h);
  let g = c.createLinearGradient(0, 800, 0, 1440);
  g.addColorStop(0, "#040a1800");
  g.addColorStop(0.75, "#040819c9");
  g.addColorStop(1, "#05091be8");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#fff9";
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(20, 20, 920, 1400, 36);
  c.stroke();
  c.font = "bold 31px Arial";
  c.fillStyle = "white";
  c.fillText("✦  DSH  /  " + report.year, 58, 89);
  if (report.cards[i].foil) {
    c.save();
    const foil = c.createLinearGradient(705, 44, 907, 115);
    ["#aff7ff", "#eee1ff", "#ffedab", "#adffde"].forEach((color, j) =>
      foil.addColorStop(j / 3, color),
    );
    c.beginPath();
    c.roundRect(708, 46, 197, 64, 13);
    c.fillStyle = "#0e1028ef";
    c.fill();
    c.strokeStyle = foil;
    c.lineWidth = 4;
    c.stroke();
    c.textAlign = "center";
    c.font = "800 36px DshOrbitron, sans-serif";
    c.fillStyle = foil;
    c.fillText("✦ FOIL", 806, 91, 166);
    c.restore();
  } else {
    c.textAlign = "right";
    c.fillText("0" + (i + 1) + "   /   03", 896, 89);
  }
  c.textAlign = "left";
  if (user) {
    c.save();
    const owner = "Owner";
    c.font = "700 20px DshOrbitron, system-ui, sans-serif";
    const ownerW = c.measureText(owner).width;
    c.font = "600 28px system-ui, sans-serif";
    const nameW = Math.min(700, c.measureText(user).width);
    const gap = 12;
    const plateW = 24 + ownerW + gap + nameW + 22;
    c.fillStyle = "rgba(4, 9, 21, .62)";
    c.beginPath();
    c.roundRect(56, 110, plateW, 50, 25);
    c.fill();
    c.strokeStyle = "rgba(255, 255, 255, .3)";
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = "#a8d7e8";
    c.font = "700 20px DshOrbitron, system-ui, sans-serif";
    c.fillText(owner, 76, 142);
    c.fillStyle = "rgba(255, 255, 255, .28)";
    c.fillRect(76 + ownerW + 6, 124, 1.5, 22);
    c.fillStyle = "#f4f8ff";
    c.font = "600 28px system-ui, sans-serif";
    c.fillText(user, 76 + ownerW + gap, 144, 700);
    c.restore();
  }
  c.font = "bold 32px Arial";
  c.fillStyle = "#e5eeff";
  c.fillText(report.cards[i].title.split("").join(" "), 62, 1066);
  c.font = "900 102px system-ui";
  c.fillStyle = "white";
  c.fillText(report.cards[i].name, 55, 1197);
  c.font = "500 40px system-ui";
  c.fillText(report.cards[i].detail, 62, 1276, 834);
  c.fillStyle = "#ffffff99";
  c.fillRect(62, 1322, 835, 2);
  c.font = "600 25px Arial";
  c.fillText(
    "U N I V E R S E     •     A N N U A L   C O L L E C T I O N",
    62,
    1379,
  );
}
