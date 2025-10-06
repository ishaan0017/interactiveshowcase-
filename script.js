// Global variables
let processes = [];
let processIdCounter = 1;
let ganttData = [];
let currentAlgorithm = 'fcfs';
let colors = [
    '#00bcd4', '#9c27b0', '#4caf50', '#ff9800', '#e91e63',
    '#3f51b5', '#8bc34a', '#ff5722', '#607d8b', '#009688'
];

// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the application
    initApp();
});

function initApp() {
    // Add event listeners
    document.getElementById('addProcessBtn').addEventListener('click', addProcess);
    document.getElementById('simulateBtn').addEventListener('click', runSimulation);
    document.getElementById('clearBtn').addEventListener('click', clearAll);
    document.getElementById('compareBtn').addEventListener('click', compareAlgorithms);
    document.getElementById('algorithmSelect').addEventListener('change', handleAlgorithmChange);

    // Add first process row
    addProcess();
}

function handleAlgorithmChange() {
    const algorithm = document.getElementById('algorithmSelect').value;
    const quantumContainer = document.getElementById('quantumContainer');
    
    // Show quantum input only for Round Robin
    if (algorithm === 'rr') {
        quantumContainer.style.display = 'block';
    } else {
        quantumContainer.style.display = 'none';
    }
}

function addProcess() {
    const tbody = document.querySelector('#processTable tbody');
    const row = document.createElement('tr');
    row.classList.add('slide-in');
    
    row.innerHTML = `
        <td>P${processIdCounter}</td>
        <td><input type="number" class="arrival-time" min="0" value="0"></td>
        <td><input type="number" class="burst-time" min="1" value="1"></td>
        <td><input type="number" class="priority" min="1" value="1"></td>
        <td><button class="neon-btn danger delete-btn">×</button></td>
    `;
    
    tbody.appendChild(row);
    
    // Add event listener to delete button
    row.querySelector('.delete-btn').addEventListener('click', function() {
        tbody.removeChild(row);
    });
    
    processIdCounter++;
}

function validateInputs() {
    let isValid = true;
    const arrivalTimeInputs = document.querySelectorAll('.arrival-time');
    const burstTimeInputs = document.querySelectorAll('.burst-time');
    
    arrivalTimeInputs.forEach(input => {
        if (input.value === '' || isNaN(parseInt(input.value)) || parseInt(input.value) < 0) {
            input.classList.add('error');
            isValid = false;
        } else {
            input.classList.remove('error');
        }
    });
    
    burstTimeInputs.forEach(input => {
        if (input.value === '' || isNaN(parseInt(input.value)) || parseInt(input.value) < 1) {
            input.classList.add('error');
            isValid = false;
        } else {
            input.classList.remove('error');
        }
    });
    
    return isValid;
}

function getProcessesFromTable() {
    processes = [];
    const rows = document.querySelectorAll('#processTable tbody tr');
    
    rows.forEach((row, index) => {
        const pid = row.cells[0].innerText;
        const arrivalTime = parseInt(row.querySelector('.arrival-time').value);
        const burstTime = parseInt(row.querySelector('.burst-time').value);
        const priority = parseInt(row.querySelector('.priority').value);
        
        processes.push({
            pid,
            arrivalTime,
            burstTime,
            priority,
            remainingTime: burstTime,
            color: colors[index % colors.length],
            startTime: -1,
            finishTime: -1,
            waitingTime: 0,
            turnaroundTime: 0
        });
    });
    
    // Sort processes by arrival time
    processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
    return processes;
}

function runSimulation() {
    if (!validateInputs()) {
        alert('Please fix the errors in the input fields.');
        return;
    }
    
    // Get processes from table
    getProcessesFromTable();
    
    if (processes.length === 0) {
        alert('Please add at least one process.');
        return;
    }
    
    // Get selected algorithm
    currentAlgorithm = document.getElementById('algorithmSelect').value;
    
    // Run the selected algorithm
    switch (currentAlgorithm) {
        case 'fcfs':
            fcfs();
            break;
        case 'sjf':
            sjf();
            break;
        case 'priority':
            priorityScheduling();
            break;
        case 'rr':
            const quantum = parseInt(document.getElementById('quantum').value) || 2;
            roundRobin(quantum);
            break;
        case 'mlfq':
            mlfq();
            break;
    }
    
    // Update UI with results
    updateResults();
    renderGanttChart();
}

// First Come First Serve (FCFS) Algorithm
function fcfs() {
    ganttData = [];
    let currentTime = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    processes.forEach(process => {
        // If current time is less than arrival time, update current time
        if (currentTime < process.arrivalTime) {
            currentTime = process.arrivalTime;
        }
        
        process.startTime = currentTime;
        process.finishTime = currentTime + process.burstTime;
        process.waitingTime = process.startTime - process.arrivalTime;
        process.turnaroundTime = process.finishTime - process.arrivalTime;
        
        totalWaitingTime += process.waitingTime;
        totalTurnaroundTime += process.turnaroundTime;
        
        // Add to Gantt chart data
        ganttData.push({
            pid: process.pid,
            startTime: process.startTime,
            endTime: process.finishTime,
            color: process.color
        });
        
        currentTime = process.finishTime;
    });
    
    // Calculate averages
    const avgWaitingTime = totalWaitingTime / processes.length;
    const avgTurnaroundTime = totalTurnaroundTime / processes.length;
    
    // Update UI with averages
    document.getElementById('avgWait').textContent = avgWaitingTime.toFixed(2);
    document.getElementById('avgTAT').textContent = avgTurnaroundTime.toFixed(2);
    
    // Calculate CPU utilization
    const totalBurstTime = processes.reduce((sum, process) => sum + process.burstTime, 0);
    const cpuUtilization = (totalBurstTime / currentTime) * 100;
    document.getElementById('cpuUtil').textContent = cpuUtilization.toFixed(2) + '%';
}

// Shortest Job First (SJF) Algorithm
function sjf() {
    ganttData = [];
    let currentTime = 0;
    let completedProcesses = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    // Create a copy of processes to work with
    const processQueue = [...processes];
    
    // Reset process properties
    processQueue.forEach(process => {
        process.remainingTime = process.burstTime;
        process.startTime = -1;
        process.finishTime = -1;
    });
    
    while (completedProcesses < processQueue.length) {
        // Find available processes at current time
        const availableProcesses = processQueue.filter(
            p => p.arrivalTime <= currentTime && p.remainingTime > 0
        );
        
        if (availableProcesses.length === 0) {
            // No process available, move time to next arrival
            const nextArrival = processQueue.find(p => p.arrivalTime > currentTime && p.remainingTime > 0);
            if (nextArrival) {
                currentTime = nextArrival.arrivalTime;
            }
            continue;
        }
        
        // Find shortest job
        const shortestJob = availableProcesses.reduce(
            (prev, curr) => prev.remainingTime < curr.remainingTime ? prev : curr
        );
        
        // If this is the first time this process runs, set start time
        if (shortestJob.startTime === -1) {
            shortestJob.startTime = currentTime;
        }
        
        // Execute the process
        currentTime += shortestJob.remainingTime;
        shortestJob.finishTime = currentTime;
        shortestJob.remainingTime = 0;
        
        // Calculate waiting and turnaround times
        shortestJob.waitingTime = shortestJob.startTime - shortestJob.arrivalTime;
        shortestJob.turnaroundTime = shortestJob.finishTime - shortestJob.arrivalTime;
        
        totalWaitingTime += shortestJob.waitingTime;
        totalTurnaroundTime += shortestJob.turnaroundTime;
        
        // Add to Gantt chart data
        ganttData.push({
            pid: shortestJob.pid,
            startTime: shortestJob.startTime,
            endTime: shortestJob.finishTime,
            color: shortestJob.color
        });
        
        completedProcesses++;
    }
    
    // Calculate averages
    const avgWaitingTime = totalWaitingTime / processQueue.length;
    const avgTurnaroundTime = totalTurnaroundTime / processQueue.length;
    
    // Update UI with averages
    document.getElementById('avgWait').textContent = avgWaitingTime.toFixed(2);
    document.getElementById('avgTAT').textContent = avgTurnaroundTime.toFixed(2);
    
    // Calculate CPU utilization
    const totalBurstTime = processQueue.reduce((sum, process) => sum + process.burstTime, 0);
    const lastFinishTime = Math.max(...processQueue.map(p => p.finishTime));
    const cpuUtilization = (totalBurstTime / lastFinishTime) * 100;
    document.getElementById('cpuUtil').textContent = cpuUtilization.toFixed(2) + '%';
}

// Priority Scheduling Algorithm
function priorityScheduling() {
    ganttData = [];
    let currentTime = 0;
    let completedProcesses = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    // Create a copy of processes to work with
    const processQueue = [...processes];
    
    // Reset process properties
    processQueue.forEach(process => {
        process.remainingTime = process.burstTime;
        process.startTime = -1;
        process.finishTime = -1;
    });
    
    while (completedProcesses < processQueue.length) {
        // Find available processes at current time
        const availableProcesses = processQueue.filter(
            p => p.arrivalTime <= currentTime && p.remainingTime > 0
        );
        
        if (availableProcesses.length === 0) {
            // No process available, move time to next arrival
            const nextArrival = processQueue.find(p => p.arrivalTime > currentTime && p.remainingTime > 0);
            if (nextArrival) {
                currentTime = nextArrival.arrivalTime;
            }
            continue;
        }
        
        // Find highest priority job (lower number = higher priority)
        const highestPriorityJob = availableProcesses.reduce(
            (prev, curr) => prev.priority < curr.priority ? prev : curr
        );
        
        // If this is the first time this process runs, set start time
        if (highestPriorityJob.startTime === -1) {
            highestPriorityJob.startTime = currentTime;
        }
        
        // Execute the process
        currentTime += highestPriorityJob.remainingTime;
        highestPriorityJob.finishTime = currentTime;
        highestPriorityJob.remainingTime = 0;
        
        // Calculate waiting and turnaround times
        highestPriorityJob.waitingTime = highestPriorityJob.startTime - highestPriorityJob.arrivalTime;
        highestPriorityJob.turnaroundTime = highestPriorityJob.finishTime - highestPriorityJob.arrivalTime;
        
        totalWaitingTime += highestPriorityJob.waitingTime;
        totalTurnaroundTime += highestPriorityJob.turnaroundTime;
        
        // Add to Gantt chart data
        ganttData.push({
            pid: highestPriorityJob.pid,
            startTime: highestPriorityJob.startTime,
            endTime: highestPriorityJob.finishTime,
            color: highestPriorityJob.color
        });
        
        completedProcesses++;
    }
    
    // Calculate averages
    const avgWaitingTime = totalWaitingTime / processQueue.length;
    const avgTurnaroundTime = totalTurnaroundTime / processQueue.length;
    
    // Update UI with averages
    document.getElementById('avgWait').textContent = avgWaitingTime.toFixed(2);
    document.getElementById('avgTAT').textContent = avgTurnaroundTime.toFixed(2);
    
    // Calculate CPU utilization
    const totalBurstTime = processQueue.reduce((sum, process) => sum + process.burstTime, 0);
    const lastFinishTime = Math.max(...processQueue.map(p => p.finishTime));
    const cpuUtilization = (totalBurstTime / lastFinishTime) * 100;
    document.getElementById('cpuUtil').textContent = cpuUtilization.toFixed(2) + '%';
}

// Round Robin Algorithm
function roundRobin(quantum) {
    ganttData = [];
    let currentTime = 0;
    let completedProcesses = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    // Create a copy of processes to work with
    const processQueue = [...processes];
    
    // Reset process properties
    processQueue.forEach(process => {
        process.remainingTime = process.burstTime;
        process.startTime = -1;
        process.finishTime = -1;
        process.lastExecutionEnd = 0;
    });
    
    // Ready queue for Round Robin
    const readyQueue = [];
    
    while (completedProcesses < processQueue.length) {
        // Add newly arrived processes to ready queue
        processQueue.forEach(process => {
            if (process.arrivalTime <= currentTime && process.remainingTime > 0 && 
                !readyQueue.includes(process) && process.lastExecutionEnd <= currentTime) {
                readyQueue.push(process);
            }
        });
        
        if (readyQueue.length === 0) {
            // No process in ready queue, move time to next arrival
            const nextArrival = processQueue.find(p => p.arrivalTime > currentTime && p.remainingTime > 0);
            if (nextArrival) {
                currentTime = nextArrival.arrivalTime;
                continue;
            } else {
                break; // All processes completed
            }
        }
        
        // Get the next process from ready queue
        const currentProcess = readyQueue.shift();
        
        // If this is the first time this process runs, set start time
        if (currentProcess.startTime === -1) {
            currentProcess.startTime = currentTime;
        }
        
        // Calculate execution time for this quantum
        const executionTime = Math.min(quantum, currentProcess.remainingTime);
        
        // Execute the process for the quantum or until completion
        const startExecution = currentTime;
        currentTime += executionTime;
        currentProcess.remainingTime -= executionTime;
        
        // Add to Gantt chart data
        ganttData.push({
            pid: currentProcess.pid,
            startTime: startExecution,
            endTime: currentTime,
            color: currentProcess.color
        });
        
        // Update process status
        if (currentProcess.remainingTime === 0) {
            // Process completed
            currentProcess.finishTime = currentTime;
            currentProcess.turnaroundTime = currentProcess.finishTime - currentProcess.arrivalTime;
            currentProcess.waitingTime = currentProcess.turnaroundTime - currentProcess.burstTime;
            
            totalWaitingTime += currentProcess.waitingTime;
            totalTurnaroundTime += currentProcess.turnaroundTime;
            
            completedProcesses++;
        } else {
            // Process not completed, update last execution time and add back to ready queue
            currentProcess.lastExecutionEnd = currentTime;
            
            // Check for new arrivals before adding this process back
            processQueue.forEach(process => {
                if (process.arrivalTime <= currentTime && process.remainingTime > 0 && 
                    !readyQueue.includes(process) && process !== currentProcess &&
                    process.lastExecutionEnd <= currentTime) {
                    readyQueue.push(process);
                }
            });
            
            // Add the current process back to ready queue
            readyQueue.push(currentProcess);
        }
    }
    
    // Calculate averages
    const avgWaitingTime = totalWaitingTime / processQueue.length;
    const avgTurnaroundTime = totalTurnaroundTime / processQueue.length;
    
    // Update UI with averages
    document.getElementById('avgWait').textContent = avgWaitingTime.toFixed(2);
    document.getElementById('avgTAT').textContent = avgTurnaroundTime.toFixed(2);
    
    // Calculate CPU utilization
    const totalBurstTime = processQueue.reduce((sum, process) => sum + process.burstTime, 0);
    const lastFinishTime = Math.max(...processQueue.map(p => p.finishTime));
    const cpuUtilization = (totalBurstTime / lastFinishTime) * 100;
    document.getElementById('cpuUtil').textContent = cpuUtilization.toFixed(2) + '%';
}

// Multilevel Feedback Queue Algorithm
function mlfq() {
    ganttData = [];
    let currentTime = 0;
    let completedProcesses = 0;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    // Create a copy of processes to work with
    const processQueue = JSON.parse(JSON.stringify(processes));
    
    // Reset process properties
    processQueue.forEach(process => {
        process.remainingTime = process.burstTime;
        process.startTime = -1;
        process.finishTime = -1;
        process.queueLevel = 0; // Start all processes at highest priority queue
        process.lastExecutionEnd = 0;
    });
    
    // Define queue levels with different time quantums
    const queueQuantums = [2, 4, 8]; // RR with quantum=2, RR with quantum=4, FCFS
    
    // Initialize multilevel queues
    const queues = [[], [], []];
    
    while (completedProcesses < processQueue.length) {
        // Add newly arrived processes to highest priority queue
        processQueue.forEach(process => {
            if (process.arrivalTime <= currentTime && process.remainingTime > 0 && 
                !queues[0].includes(process) && !queues[1].includes(process) && !queues[2].includes(process) &&
                process.lastExecutionEnd <= currentTime) {
                queues[process.queueLevel].push(process);
            }
        });
        
        // Find the highest priority non-empty queue
        let selectedQueue = -1;
        for (let i = 0; i < queues.length; i++) {
            if (queues[i].length > 0) {
                selectedQueue = i;
                break;
            }
        }
        
        if (selectedQueue === -1) {
            // No process in any queue, move time to next arrival
            const nextArrival = processQueue.find(p => p.arrivalTime > currentTime && p.remainingTime > 0);
            if (nextArrival) {
                currentTime = nextArrival.arrivalTime;
                continue;
            } else {
                break; // All processes completed
            }
        }
        
        // Get the next process from the selected queue
        const currentProcess = queues[selectedQueue].shift();
        
        // If this is the first time this process runs, set start time
        if (currentProcess.startTime === -1) {
            currentProcess.startTime = currentTime;
        }
        
        // Get quantum for the current queue level
        const quantum = selectedQueue < 2 ? queueQuantums[selectedQueue] : Infinity; // Last queue is FCFS
        
        // Calculate execution time for this quantum
        const executionTime = Math.min(quantum, currentProcess.remainingTime);
        
        // Execute the process for the quantum or until completion
        const startExecution = currentTime;
        currentTime += executionTime;
        currentProcess.remainingTime -= executionTime;
        
        // Add to Gantt chart data
        ganttData.push({
            pid: currentProcess.pid,
            startTime: startExecution,
            endTime: currentTime,
            color: currentProcess.color
        });
        
        // Update process status
        if (currentProcess.remainingTime === 0) {
            // Process completed
            currentProcess.finishTime = currentTime;
            currentProcess.turnaroundTime = currentProcess.finishTime - currentProcess.arrivalTime;
            currentProcess.waitingTime = currentProcess.turnaroundTime - currentProcess.burstTime;
            
            totalWaitingTime += currentProcess.waitingTime;
            totalTurnaroundTime += currentProcess.turnaroundTime;
            
            completedProcesses++;
        } else {
            // Process not completed, demote to lower priority queue if not already at lowest
            if (currentProcess.queueLevel < queues.length - 1) {
                currentProcess.queueLevel++;
            }
            
            // Update last execution time
            currentProcess.lastExecutionEnd = currentTime;
            
            // Add back to appropriate queue
            queues[currentProcess.queueLevel].push(currentProcess);
        }
    }
    
    // Calculate averages
    const avgWaitingTime = totalWaitingTime / processQueue.length;
    const avgTurnaroundTime = totalTurnaroundTime / processQueue.length;
    
    // Update UI with averages
    document.getElementById('avgWait').textContent = avgWaitingTime.toFixed(2);
    document.getElementById('avgTAT').textContent = avgTurnaroundTime.toFixed(2);
    
    // Calculate CPU utilization
    const totalBurstTime = processQueue.reduce((sum, process) => sum + process.burstTime, 0);
    const lastFinishTime = Math.max(...processQueue.map(p => p.finishTime));
    const cpuUtilization = (totalBurstTime / lastFinishTime) * 100;
    document.getElementById('cpuUtil').textContent = cpuUtilization.toFixed(2) + '%';
}

function renderGanttChart() {
    const ganttContainer = document.getElementById('gantt');
    const timeMarkers = document.getElementById('timeMarkers');
    ganttContainer.innerHTML = '';
    timeMarkers.innerHTML = '';
    
    if (ganttData.length === 0) return;
    
    // Find the total time span
    const endTime = Math.max(...ganttData.map(block => block.endTime));
    
    // Create Gantt bars
    ganttData.forEach(block => {
        const bar = document.createElement('div');
        bar.className = 'gantt-bar';
        
        // Calculate width as percentage of total time
        const width = ((block.endTime - block.startTime) / endTime) * 100;
        bar.style.width = `${width}%`;
        bar.style.backgroundColor = block.color;
        
        // Add process ID label
        bar.innerHTML = `<span>${block.pid}</span>`;
        
        ganttContainer.appendChild(bar);
    });
    
    // Add time markers
    const numMarkers = 10; // Number of time markers to display
    for (let i = 0; i <= numMarkers; i++) {
        const marker = document.createElement('div');
        const time = Math.round((endTime / numMarkers) * i);
        marker.textContent = time;
        timeMarkers.appendChild(marker);
    }
    
    // Add animation class to make it appear smoothly
    ganttContainer.classList.add('slide-in');
}

function updateResults() {
    const tbody = document.querySelector('#resultTable tbody');
    tbody.innerHTML = '';
    
    processes.forEach(process => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${process.pid}</td>
            <td>${process.arrivalTime}</td>
            <td>${process.burstTime}</td>
            <td>${process.finishTime}</td>
            <td>${process.turnaroundTime}</td>
            <td>${process.waitingTime}</td>
        `;
        tbody.appendChild(row);
    });
}

function compareAlgorithms() {
    if (!validateInputs()) {
        alert('Please fix the errors in the input fields.');
        return;
    }
    
    // Get processes from table
    getProcessesFromTable();
    
    if (processes.length === 0) {
        alert('Please add at least one process.');
        return;
    }
    
    // Show comparison panel
    document.getElementById('comparisonPanel').style.display = 'block';
    
    // Run all algorithms and collect metrics
    const algorithms = ['fcfs', 'sjf', 'priority', 'rr', 'mlfq'];
    const algorithmNames = ['FCFS', 'SJF', 'Priority', 'Round Robin', 'MLFQ'];
    const metrics = {
        waitingTime: [],
        turnaroundTime: [],
        cpuUtilization: []
    };
    
    // Store original processes
    const originalProcesses = JSON.parse(JSON.stringify(processes));
    
    // Run each algorithm
    algorithms.forEach(algo => {
        // Reset processes for each algorithm
        processes = JSON.parse(JSON.stringify(originalProcesses));
        
        // Ensure each process has the necessary properties
        processes.forEach(p => {
            p.waitingTime = 0;
            p.turnaroundTime = 0;
            p.remainingTime = p.burstTime;
            p.startTime = -1;
            p.finishTime = -1;
        });
        
        // Run algorithm
        switch (algo) {
            case 'fcfs':
                fcfs();
                break;
            case 'sjf':
                sjf();
                break;
            case 'priority':
                priorityScheduling();
                break;
            case 'rr':
                const quantum = parseInt(document.getElementById('quantum').value) || 2;
                roundRobin(quantum);
                break;
            case 'mlfq':
                mlfq();
                break;
        }
        
        // Calculate metrics
        const avgWaitingTime = processes.reduce((sum, p) => sum + (p.waitingTime || 0), 0) / processes.length;
        const avgTurnaroundTime = processes.reduce((sum, p) => sum + (p.turnaroundTime || 0), 0) / processes.length;
        const totalBurstTime = processes.reduce((sum, p) => sum + p.burstTime, 0);
        const lastFinishTime = Math.max(...processes.map(p => p.finishTime || 0));
        const cpuUtilization = (totalBurstTime / Math.max(1, lastFinishTime)) * 100;
        
        metrics.waitingTime.push(avgWaitingTime);
        metrics.turnaroundTime.push(avgTurnaroundTime);
        metrics.cpuUtilization.push(cpuUtilization);
    });
    
    // Restore original processes
    processes = JSON.parse(JSON.stringify(originalProcesses));
    
    // Create comparison chart
    createComparisonChart(algorithmNames, metrics);
}

function createComparisonChart(algorithms, metrics) {
    const ctx = document.getElementById('comparisonChart').getContext('2d');
    
    // Destroy previous chart if exists
    if (window.comparisonChart) {
        window.comparisonChart.destroy();
    }
    
    // Create new chart
    window.comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: algorithms,
            datasets: [
                {
                    label: 'Avg. Waiting Time',
                    data: metrics.waitingTime,
                    backgroundColor: 'rgba(0, 243, 255, 0.7)',
                    borderColor: 'rgba(0, 243, 255, 1)',
                    borderWidth: 1
                },
                {
                    label: 'Avg. Turnaround Time',
                    data: metrics.turnaroundTime,
                    backgroundColor: 'rgba(157, 78, 221, 0.7)',
                    borderColor: 'rgba(157, 78, 221, 1)',
                    borderWidth: 1
                },
                {
                    label: 'CPU Utilization (%)',
                    data: metrics.cpuUtilization,
                    backgroundColor: 'rgba(76, 175, 80, 0.7)',
                    borderColor: 'rgba(76, 175, 80, 1)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                }
            }
        }
    });
}

function clearAll() {
    // Clear process table
    const tbody = document.querySelector('#processTable tbody');
    tbody.innerHTML = '';
    
    // Reset process counter
    processIdCounter = 1;
    
    // Clear results
    document.querySelector('#resultTable tbody').innerHTML = '';
    document.getElementById('avgWait').textContent = '0.00';
    document.getElementById('avgTAT').textContent = '0.00';
    document.getElementById('cpuUtil').textContent = '0%';
    
    // Clear Gantt chart
    document.getElementById('gantt').innerHTML = '';
    document.getElementById('timeMarkers').innerHTML = '';
    
    // Hide comparison panel
    document.getElementById('comparisonPanel').style.display = 'none';
    
    // Add first process row
    addProcess();
}