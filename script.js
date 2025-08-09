const csvUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vR5zRIPM-JcAg3e9m4G-rRJ5v7VGvz_T26VOCj-xiJrLxRZetVdn_0d6RUY6Cbi4EafilJ9iLWF7DnU/pub?gid=0&single=true&output=csv";
let originalData = [];

async function loadCSV() {
  const response = await fetch(csvUrl);
  const text = await response.text();
  const rows = text.split('\n').map(r => r.split(','));
  const data = rows.slice(1).filter(row => row.length >= 10);
  originalData = data;

  const centerSet = new Set();
  const godownMap = {};

  data.forEach(row => {
    const center = row[2].trim();
    const godown = row[4].split('/')[0].trim();
    if (center) centerSet.add(center);
    if (!godownMap[center]) godownMap[center] = new Set();
    godownMap[center].add(godown);
  });

  const centerSelect = document.getElementById("centerSelect");
  centerSet.forEach(center => {
    const option = document.createElement("option");
    option.value = center;
    option.textContent = center;
    centerSelect.appendChild(option);
  });

  centerSelect.addEventListener("change", () => {
    const selectedCenter = centerSelect.value;
    const godownSelect = document.getElementById("godownSelect");
    godownSelect.innerHTML = '<option value="ALL">ALL</option>';
    if (selectedCenter === "ALL") {
      let allGodowns = new Set();
      Object.values(godownMap).forEach(set => set.forEach(v => allGodowns.add(v)));
      allGodowns.forEach(g => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        godownSelect.appendChild(opt);
      });
    } else {
      godownMap[selectedCenter].forEach(g => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        godownSelect.appendChild(opt);
      });
    }
  });

  centerSelect.dispatchEvent(new Event("change"));
}

function filterData() {
  const center = document.getElementById("centerSelect").value;
  const godown = document.getElementById("godownSelect").value;

  let filtered = originalData;

  if (center !== "ALL") {
    filtered = filtered.filter(row => row[2].trim() === center);
  }

  if (godown !== "ALL") {
    filtered = filtered.filter(row => row[4].split('/')[0].trim() === godown);
  }

  const fpsMap = {};

  filtered.forEach(row => {
    const fpsCode = row[3].trim();
    const wheatKg = parseFloat(row[9]) || 0;
    const wheatQtls = wheatKg / 100;

    if (!fpsMap[fpsCode]) {
      fpsMap[fpsCode] = 0;
    }
    fpsMap[fpsCode] += wheatQtls;
  });

  let totalWheat = 0;
  const tableRows = [
    `<tr><th>S.No.</th><th>FPS Code</th><th>Wheat Quantity (Qtls)</th></tr>`
  ];
  const fpsCodes = Object.keys(fpsMap).sort();

  fpsCodes.forEach((fps, idx) => {
    const qty = fpsMap[fps].toFixed(2);
    totalWheat += parseFloat(qty);
    tableRows.push(`<tr><td>${idx + 1}</td><td>${fps}</td><td>${qty}</td></tr>`);
  });

  tableRows.push(`<tr class="total-row"><td></td><td>Total</td><td>${totalWheat.toFixed(2)}</td></tr>`);

  document.getElementById("tableContainer").innerHTML =
    `<div id="pdfContent"><table>${tableRows.join("")}</table></div>`;
}

function downloadPDF() {
  const element = document.getElementById("pdfContent");
  if (!element) {
    alert("Please filter data first.");
    return;
  }
  const opt = {
    margin: 0.5,
    filename: 'filtered_fps_data.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
  };
  html2pdf().from(element).set(opt).save();
}

loadCSV();
