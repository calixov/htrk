/* =========================================
   SOLO LEVELING HABIT TRACKER - CORE SYSTEM
   ========================================= */

let tasks = JSON.parse(localStorage.getItem('systemQuests')) || [];
let historyRecords = JSON.parse(localStorage.getItem('systemHistory')) || [];

function saveTasks() { localStorage.setItem('systemQuests', JSON.stringify(tasks)); }
function saveHistory() { localStorage.setItem('systemHistory', JSON.stringify(historyRecords)); }

/* --- سیستم نویگیشن (تب‌ها) --- */
function switchTab(viewId, clickedBtn) {
    document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');
    if (clickedBtn) {
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        clickedBtn.classList.add('active');
    }
    if (viewId === 'historyView') renderHistory();
}

/* --- افزودن تسک جدید --- */
function addNewQuest() {
    const input = document.getElementById('questInput');
    const daySelect = document.getElementById('questDaySelect');
    const isBonus = document.getElementById('bonusQuestCheck').checked;
    
    if (input && input.value.trim() !== "") {
        let activeDaysArray = [true, true, true, true, true, true, true];
        if (daySelect.value !== "all") {
            activeDaysArray = [false, false, false, false, false, false, false];
            activeDaysArray[parseInt(daySelect.value)] = true;
        }

        const task = {
            id: Date.now(),
            name: input.value.trim(),
            status: [false, false, false, false, false, false, false],
            activeDays: activeDaysArray,
            isBonus: isBonus
        };

        tasks.push(task);
        saveTasks();
        
        input.value = ""; 
        daySelect.value = "all";
        document.getElementById('bonusQuestCheck').checked = false; 
        
        renderTable(); 
        switchTab('statusView', document.querySelectorAll('.nav-btn')[0]);
    }
}

/* --- تغییر وضعیت (تیک زدن خانه‌ها) --- */
function toggleTask(taskId, dayIndex) {
    const task = tasks.find(t => t.id === taskId);
    if (task && (!task.activeDays || task.activeDays[dayIndex])) {
        task.status[dayIndex] = !task.status[dayIndex];
        saveTasks();
        renderTable(); 
    }
}

/* --- توابع ویرایش (Edit Modal) --- */
function openEditModal(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // پر کردن فرم ویرایش با اطلاعات فعلی تسک
    document.getElementById('editQuestId').value = task.id;
    document.getElementById('editQuestInput').value = task.name;
    document.getElementById('editBonusQuestCheck').checked = task.isBonus || false;

    let dayValue = "all";
    if (task.activeDays && task.activeDays.includes(false)) {
        dayValue = task.activeDays.indexOf(true).toString();
    }
    document.getElementById('editQuestDaySelect').value = dayValue;

    // نمایش پنجره پاپ‌آپ
    document.getElementById('editModal').classList.remove('hidden');
}

function closeEditModal() {
    document.getElementById('editModal').classList.add('hidden');
}

function saveEditedQuest() {
    const id = parseInt(document.getElementById('editQuestId').value);
    const newName = document.getElementById('editQuestInput').value.trim();
    const daySelect = document.getElementById('editQuestDaySelect').value;
    const isBonus = document.getElementById('editBonusQuestCheck').checked;

    if (newName === "") return;

    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
        tasks[taskIndex].name = newName;
        tasks[taskIndex].isBonus = isBonus;

        let activeDaysArray = [true, true, true, true, true, true, true];
        if (daySelect !== "all") {
            activeDaysArray = [false, false, false, false, false, false, false];
            activeDaysArray[parseInt(daySelect)] = true;
            
            // اگر روز تغییر کرد، تیک روزهای غیرفعال شده را پاک کن
            for(let i=0; i<7; i++) {
                if(!activeDaysArray[i]) tasks[taskIndex].status[i] = false;
            }
        }
        tasks[taskIndex].activeDays = activeDaysArray;

        saveTasks();
        closeEditModal();
        renderTable();
    }
}

/* --- تابع حذف (Drop Quest) --- */
function deleteQuest(taskId) {
    // گرفتن تاییدیه قبل از حذف
    if (confirm("SYSTEM WARNING: Are you sure you want to drop this quest? All its data will be erased!")) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderTable();
    }
}

/* --- محاسبات روزانه و Limit Break --- */
function getDayProgress(dayIndex) {
    let totalBase = 0, completedBase = 0, completedBonus = 0;

    tasks.forEach(task => {
        const isActive = task.activeDays ? task.activeDays[dayIndex] : true;
        if (isActive) {
            if (task.isBonus) {
                if (task.status[dayIndex]) completedBonus++;
            } else {
                totalBase++;
                if (task.status[dayIndex]) completedBase++;
            }
        }
    });

    if (totalBase === 0 && completedBonus === 0) return null; 

    let baseRate = totalBase > 0 ? (completedBase / totalBase) * 100 : 0;
    return Math.round(baseRate) + (completedBonus * 20);
}

function updateDailyStats() {
    let todayIndex = (new Date().getDay() + 1) % 7; 
    let yesterdayIndex = todayIndex === 0 ? null : todayIndex - 1; 

    let todayRate = getDayProgress(todayIndex);
    let yesterdayRate = yesterdayIndex !== null ? getDayProgress(yesterdayIndex) : null;

    const mainText = document.getElementById('todayProgressStats');
    const compareText = document.getElementById('compareStats');

    if (todayRate === null) {
        mainText.innerText = "TODAY'S RATE: NO QUESTS ASSIGNED";
        mainText.className = "";
        compareText.innerText = "";
    } else {
        if (todayRate > 100) {
            mainText.innerHTML = `TODAY'S RATE: <span class="limit-break">${todayRate}% (LIMIT BREAK)</span>`;
        } else {
            mainText.innerText = `TODAY'S RATE: ${todayRate}%`;
            mainText.className = "";
        }
        
        if (yesterdayIndex === null) {
            compareText.innerText = "CYCLE JUST STARTED";
            compareText.className = "stat-same";
        } else if (yesterdayRate === null) {
            compareText.innerText = "NO QUESTS YESTERDAY";
            compareText.className = "stat-same";
        } else {
            let diff = todayRate - yesterdayRate;
            if (diff > 0) {
                compareText.innerHTML = `UP ${diff}% FROM YESTERDAY <span style="font-size:1.5em;">▲</span>`;
                compareText.className = "stat-up";
            } else if (diff < 0) {
                compareText.innerHTML = `DOWN ${Math.abs(diff)}% FROM YESTERDAY <span style="font-size:1.5em;">▼</span>`;
                compareText.className = "stat-down";
            } else {
                compareText.innerHTML = `NO CHANGE <span style="font-size:1.5em;">▶</span>`;
                compareText.className = "stat-same";
            }
        }
    }

    const dailyRow = document.getElementById('dailyPercentagesRow');
    if (dailyRow) {
        let rowHtml = '<td style="text-align: left; color: #00d4ff;">DAILY RATE:</td>';
        for (let i = 0; i < 7; i++) {
            let rate = getDayProgress(i);
            rowHtml += `<td>${rate === null ? '-' : rate + '%'}</td>`;
        }
        rowHtml += `<td></td>`; // ستون خالی زیر ستون اکشن
        dailyRow.innerHTML = rowHtml;
    }
}

/* --- رسم جدول اصلی --- */
function renderTable() {
    const tbody = document.getElementById('taskBody');
    if (!tbody) return;
    tbody.innerHTML = "";

    tasks.forEach(task => {
        const row = document.createElement('tr');
        
        const nameClass = task.isBonus ? "quest-name bonus" : "quest-name";
        let cellsHtml = `<td class="${nameClass}" style="text-align: left; font-weight: bold;">
                            ${task.name.toUpperCase()} ${task.isBonus ? '★' : ''}
                         </td>`;
        
        for (let i = 0; i < 7; i++) {
            const isActive = task.activeDays ? task.activeDays[i] : true;
            if (!isActive) {
                cellsHtml += `<td class="day-cell disabled"></td>`;
            } else {
                let completedClass = task.status[i] ? (task.isBonus ? 'bonus-completed' : 'completed') : '';
                cellsHtml += `<td class="day-cell ${completedClass}" onclick="toggleTask(${task.id}, ${i})"></td>`;
            }
        }
        
        // ستون ACTION (دکمه‌های ویرایش و حذف)
        cellsHtml += `<td>
                        <button class="action-btn edit-btn" onclick="openEditModal(${task.id})">EDIT</button>
                        <button class="action-btn delete-btn" onclick="deleteQuest(${task.id})">DROP</button>
                      </td>`;

        row.innerHTML = cellsHtml;
        tbody.appendChild(row);
    });

    updateDailyStats();
}

/* --- پایان چرخه و تاریخچه --- */
function archiveWeek() {
    if (confirm("Complete cycle and archive? Current progress will be saved to history.")) {
        historyRecords.push({
            date: new Date().toLocaleDateString('en-US'),
            quests: JSON.parse(JSON.stringify(tasks))
        });
        saveHistory();
        
        tasks.forEach(task => { task.status = [false, false, false, false, false, false, false]; });
        saveTasks();
        renderTable();
    }
}

function renderHistory() {
    const container = document.getElementById('historyContainer');
    if (!container) return;
    container.innerHTML = historyRecords.length === 0 ? "<p style='text-align:center;'>NO RECORDS</p>" : "";
    
    [...historyRecords].reverse().forEach(record => {
        const recordDiv = document.createElement('div');
        recordDiv.className = 'history-record';
        let html = `<div class="history-date">CYCLE: ${record.date}</div><table><tbody>`;
        
        record.quests.forEach(task => {
            html += `<tr><td style="text-align: left;">${task.name.toUpperCase()}</td>`;
            for (let i = 0; i < 7; i++) {
                const isActive = task.activeDays ? task.activeDays[i] : true;
                if (!isActive) {
                    html += `<td class="day-cell disabled" style="cursor:default; width:20px; height:20px;"></td>`;
                } else {
                    const compClass = task.status[i] ? (task.isBonus ? 'bonus-completed' : 'completed') : '';
                    html += `<td class="day-cell ${compClass}" style="cursor:default; width:20px; height:20px;"></td>`;
                }
            }
            html += `</tr>`;
        });
        html += `</tbody></table>`;
        recordDiv.innerHTML = html;
        container.appendChild(recordDiv);
    });
}

// بستن پنجره پاپ‌آپ با کلیک بیرون از باکس
document.getElementById('editModal')?.addEventListener('click', function(e) {
    if (e.target === this) closeEditModal();
});

document.addEventListener('DOMContentLoaded', () => {
    renderTable();
    const firstTabBtn = document.querySelector('.nav-btn');
    if(firstTabBtn) firstTabBtn.classList.add('active');
});
/* =========================================
   SYSTEM BACKUP & RESTORE (DATA MANAGEMENT)
   ========================================= */

// تابع خروجی گرفتن (دانلود فایل)
function exportData() {
    // جمع‌آوری کل داده‌های سیستم
    const systemData = {
        quests: tasks,
        history: historyRecords,
        exportDate: new Date().toLocaleDateString('en-US')
    };

    // تبدیل داده‌ها به فرمت متنی JSON
    const dataStr = JSON.stringify(systemData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    // ساخت یک لینک مخفی برای دانلود و کلیک خودکار روی آن
    const link = document.createElement('a');
    link.href = url;
    link.download = `SoloLeveling_SystemData_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert("SYSTEM DATA EXTRACTED SUCCESSFULLY.");
}

// تابع وارد کردن داده‌ها (خواندن فایل)
function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // بررسی اینکه آیا فایل واقعاً فایل دیتای ماست؟
            if (importedData.quests && importedData.history) {
                if (confirm("WARNING: Importing data will overwrite your current progress. Proceed?")) {
                    // جایگزینی اطلاعات جدید با قبلی
                    tasks = importedData.quests;
                    historyRecords = importedData.history;
                    
                    // ذخیره در حافظه مرورگر
                    saveTasks();
                    saveHistory();
                    
                    // بروزرسانی صفحه
                    renderTable();
                    if(!document.getElementById('historyView').classList.contains('hidden')) {
                        renderHistory();
                    }
                    
                    alert("SYSTEM RESTORED SUCCESSFULLY.");
                    // پاک کردن ورودی فایل تا بتوان دوباره همان فایل را انتخاب کرد
                    event.target.value = ""; 
                }
            } else {
                alert("ERROR: INVALID SYSTEM DATA FILE.");
            }
        } catch (error) {
            alert("ERROR: FAILED TO READ FILE.");
        }
    };
    reader.readAsText(file);
}