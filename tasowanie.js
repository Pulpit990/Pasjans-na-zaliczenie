const kolory = ["H", "D", "C", "S"];
// Jeśli Twoje pliki mają "T" zamiast "10", zmień to tutaj:
const wartosci = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K"];

let talia = [];
let kolumny = [[], [], [], [], [], [], []];
let odpad = [];
let fundamenty = { "H": [], "D": [], "C": [], "S": [] };

function nowaGra() {
    stworzTalie();
    tasujTalie();
    rozdajKarty();
}

function stworzTalie() {
    talia = [];
    for (let s = 0; s < kolory.length; s++) {
        for (let v = 0; v < wartosci.length; v++) {
            talia.push({
                wartosc: wartosci[v],
                kolor: kolory[s],
                czyWidoczna: false,
                waga: v + 1,
                isRed: (kolory[s] === "H" || kolory[s] === "D")
            });
        }
    }
}

function tasujTalie() {
    for (let i = talia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [talia[i], talia[j]] = [talia[j], talia[i]];
    }
}

function rozdajKarty() {
    kolumny = [[], [], [], [], [], [], []];
    odpad = [];
    fundamenty = { "H": [], "D": [], "C": [], "S": [] };
    
    for (let i = 0; i < 7; i++) {
        for (let j = i; j < 7; j++) {
            if (talia.length > 0) {
                let k = talia.pop();
                k.czyWidoczna = (i === j);
                kolumny[j].push(k);
            }
        }
    }
    wyswietlPlansze();
}

function dobierzKarte() {
    if (talia.length > 0) {
        let k = talia.pop();
        k.czyWidoczna = true;
        odpad.push(k);
    } else if (odpad.length > 0) {
        // Reset talii: bierzemy odpad, odwracamy kolejność i zakrywamy
        talia = [...odpad].reverse();
        talia.forEach(k => k.czyWidoczna = false);
        odpad = [];
    }
    wyswietlPlansze();
}

function sprobujNaFundament(karta, info) {
    const stos = fundamenty[karta.kolor];
    const ostatniaWaga = stos.length === 0 ? 0 : stos[stos.length - 1].waga;

    if (karta.waga === ostatniaWaga + 1) {
        stos.push(karta);
        if (info.zrodlo === "waste") {
            odpad.pop();
        } else {
            kolumny[info.colIndex].pop();
            const kol = kolumny[info.colIndex];
            if (kol.length > 0) kol[kol.length - 1].czyWidoczna = true;
        }
        wyswietlPlansze();
        if (fundamenty.H.length + fundamenty.D.length + fundamenty.C.length + fundamenty.S.length === 52) {
            alert("ZWYCIĘSTWO!");
        }
        return true;
    }
    return false;
}

function stworzElementKarty(karta, colIndex, cardIndex, zrodlo = "tableau") {
    const img = document.createElement("img");
    img.classList.add("karta-img");
    const imgPath = karta.czyWidoczna ? `cards/${karta.wartosc}${karta.kolor}.svg` : `cards/back.svg`;
    img.src = imgPath;

    img.onerror = () => {
        img.src = "https://via.placeholder.com/100x145/ffffff/000000?text=" + karta.wartosc + karta.kolor;
    };

    if (karta.czyWidoczna) {
        img.classList.add("draggable");
        img.draggable = true;
        img.ondragstart = (e) => {
            e.dataTransfer.setData("text/plain", JSON.stringify({colIndex, cardIndex, zrodlo}));
        };
        img.onclick = () => {
            if (zrodlo === "waste" || cardIndex === kolumny[colIndex].length - 1) {
                sprobujNaFundament(karta, {zrodlo, colIndex});
            }
        };
    }
    return img;
}

function wyswietlPlansze() {
    // 1. Talia
    const deckPile = document.getElementById("deck-pile");
    deckPile.innerHTML = "";
    deckPile.onclick = dobierzKarte;
    if (talia.length > 0) {
        const back = document.createElement("img");
        back.src = "cards/back.svg";
        back.classList.add("karta-img");
        deckPile.appendChild(back);
    }

    // 2. Odpad
    const wastePile = document.getElementById("waste-pile");
    wastePile.innerHTML = "";
    if (odpad.length > 0) {
        wastePile.appendChild(stworzElementKarty(odpad[odpad.length - 1], "waste", odpad.length - 1, "waste"));
    }

    // 3. Asy
    kolory.forEach(kolor => {
        const slot = document.getElementById(`f-${kolor}`);
        slot.innerHTML = "";
        const stos = fundamenty[kolor];
        if (stos.length > 0) {
            const k = stos[stos.length - 1];
            const img = document.createElement("img");
            img.src = `cards/${k.wartosc}${k.kolor}.svg`;
            img.classList.add("karta-img");
            slot.appendChild(img);
        }
    });

    // 4. Kolumny
    const tableau = document.getElementById("tableau");
    tableau.innerHTML = "";
    kolumny.forEach((kol, cIdx) => {
        const d = document.createElement("div");
        d.classList.add("column");
        kol.forEach((k, kIdx) => d.appendChild(stworzElementKarty(k, cIdx, kIdx)));
        d.ondragover = e => e.preventDefault();
        d.ondrop = e => obsluzDrop(e, cIdx);
        tableau.appendChild(d);
    });
}

function obsluzDrop(e, celIdx) {
    e.preventDefault();
    const raw = e.dataTransfer.getData("text/plain");
    if(!raw) return;
    const d = JSON.parse(raw);
    
    let kPrzenoszone = (d.zrodlo === "waste") ? [odpad[odpad.length-1]] : kolumny[d.colIndex].slice(d.cardIndex);
    const kMocowana = kPrzenoszone[0];
    const celKol = kolumny[celIdx];
    const ost = celKol[celKol.length-1];

    let ok = false;
    if(celKol.length === 0) {
        if(kMocowana.wartosc === "K") ok = true;
    } else if(kMocowana.isRed !== ost.isRed && kMocowana.waga === ost.waga - 1) {
        ok = true;
    }

    if(ok) {
        if(d.zrodlo === "waste") odpad.pop();
        else kolumny[d.colIndex].splice(d.cardIndex);
        kolumny[celIdx].push(...kPrzenoszone);
        if(d.zrodlo !== "waste" && kolumny[d.colIndex].length > 0) {
            kolumny[d.colIndex][kolumny[d.colIndex].length-1].czyWidoczna = true;
        }
    }
    wyswietlPlansze();
}

nowaGra();