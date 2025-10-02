let currentStep = 0;
    let totalSteps = 0;
    let dpSteps = [];
    let coinPickingSteps = [];
    let autoPlayInterval = null;
    let dpMatrix = [];
    let coins = [];
    let amount = 0;
    let dpTableCells = [];

    document.getElementById('solve-btn').addEventListener('click', () => {
      const coinsInput = document.getElementById('coins').value.trim();
      const amountInput = document.getElementById('amount').value.trim();

      if (!coinsInput || !amountInput) {
        alert('Please enter both coin denominations and target amount.');
        return;
      }

      coins = coinsInput.split(',').map(coin => parseInt(coin.trim(), 10)).filter(coin => !isNaN(coin));
      amount = parseInt(amountInput, 10);

      if (coins.length === 0 || isNaN(amount) || amount <= 0) {
        alert('Please enter valid coin denominations and target amount.');
        return;
      }

      currentStep = 0;
      dpSteps = [];
      coinPickingSteps = [];

      if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        document.getElementById('auto-btn').innerHTML = 'Auto Play';
      }

      document.getElementById('results-section').style.display = 'block';
      document.getElementById('visualization-section').style.display = 'block';
      document.getElementById('step-explanation').style.display = 'block';

      solveProblem();

      document.getElementById('step-nav').style.display = 'flex';
      
      updateStepInfo();
      
      showStep();
    });

    document.getElementById('clear-btn').addEventListener('click', () => {
      document.getElementById('coins').value = '';
      document.getElementById('amount').value = '';
      document.getElementById('results-section').style.display = 'none';
      document.getElementById('visualization-section').style.display = 'none';
      document.getElementById('step-nav').style.display = 'none';
      document.getElementById('step-explanation').style.display = 'none';
      
      if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        document.getElementById('auto-btn').innerHTML = 'Auto Play';
      }
    });

    document.getElementById('prev-btn').addEventListener('click', () => {
      if (currentStep > 0) {
        currentStep--;
        showStep();
        updateStepInfo();
      }
    });

    document.getElementById('next-btn').addEventListener('click', () => {
      if (currentStep < totalSteps - 1) {
        currentStep++;
        showStep();
        updateStepInfo();
      }
    });

    document.getElementById('auto-btn').addEventListener('click', () => {
      if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
        document.getElementById('auto-btn').innerHTML = 'Auto Play';
      } else {
        document.getElementById('auto-btn').innerHTML = 'Stop';
        autoPlayInterval = setInterval(() => {
          if (currentStep < totalSteps - 1) {
            currentStep++;
            showStep();
            updateStepInfo();
          } else {
            clearInterval(autoPlayInterval);
            autoPlayInterval = null;
            document.getElementById('auto-btn').innerHTML = 'Auto Play';
          }
        }, 1500);
      }
    });

    function updateStepInfo() {
      document.getElementById('step-info').textContent = `Step ${currentStep + 1} of ${totalSteps}`;
      
      document.getElementById('prev-btn').disabled = currentStep === 0;
      document.getElementById('next-btn').disabled = currentStep === totalSteps - 1;
    }

    function solveProblem() {
      const dpResult = dpCoinChange(coins, amount);
      const dpCoinsText = dpResult.coinsUsed.length > 0 ? 
        `Optimal Solution: ${dpResult.coinsUsed.join(' + ')} = ${amount} (Total: ${dpResult.coinsUsed.length} coins)` :
        'No solution possible with the given coins';
      document.getElementById('dp-result').innerText = dpCoinsText;
      dpMatrix = dpResult.matrix;
      dpSteps = generateDPSteps(dpMatrix, coins, amount);

      coinPickingSteps = generateCoinPickingSteps(dpResult.coinsUsed, amount);

      totalSteps = dpSteps.length + coinPickingSteps.length;

      initializeDPMatrix(dpMatrix, coins, amount);
    }

    function initializeDPMatrix(matrix, coins, amount) {
      const dpMatrixElement = document.getElementById('dp-matrix');
      dpMatrixElement.innerHTML = '';

      const tableElement = document.createElement('table');
      tableElement.classList.add('table', 'table-bordered', 'table-sm');

      const headerRow = document.createElement('tr');
      const headerCell = document.createElement('th');
      headerCell.innerText = 'Coins \\ Amount';
      headerCell.style.fontSize = '12px';
      headerRow.appendChild(headerCell);

      for (let i = 0; i <= amount; i++) {
        const headerCell = document.createElement('th');
        headerCell.innerText = i;
        headerCell.style.fontSize = '12px';
        headerRow.appendChild(headerCell);
      }
      tableElement.appendChild(headerRow);

      dpTableCells = [];
      for (let row = 0; row <= coins.length; row++) {
        const rowElement = document.createElement('tr');
        const firstCell = document.createElement('td');
        firstCell.innerText = row === 0 ? 'Base' : `+${coins[row - 1]}`;
        firstCell.style.fontSize = '12px';
        firstCell.style.fontWeight = 'bold';
        rowElement.appendChild(firstCell);
        
        const rowCells = [];
        for (let col = 0; col <= amount; col++) {
          const cell = document.createElement('td');
          cell.innerText = matrix[row][col] === Infinity ? '∞' : matrix[row][col];
          cell.style.fontSize = '12px';
          cell.classList.add('hidden-cell');
          rowElement.appendChild(cell);
          rowCells.push(cell);
        }
        
        tableElement.appendChild(rowElement);
        dpTableCells.push(rowCells);
      }

      dpMatrixElement.appendChild(tableElement);

      for (let i = 0; i <= coins.length; i++) {
        if (dpTableCells[i] && dpTableCells[i][0]) {
          dpTableCells[i][0].classList.remove('hidden-cell');
          dpTableCells[i][0].classList.add('visible-cell');
        }
      }
      for (let j = 0; j <= amount; j++) {
        if (dpTableCells[0] && dpTableCells[0][j]) {
          dpTableCells[0][j].classList.remove('hidden-cell');
          dpTableCells[0][j].classList.add('visible-cell');
        }
      }
    }

    function generateDPSteps(matrix, coins, amount) {
      const steps = [];
      
      steps.push({
        type: 'dp-init',
        message: 'Initializing DP table with base cases...\n\n• dp[i][0] = 0 for all i (0 coins needed for amount 0)\n• dp[0][j] = ∞ for j > 0 (impossible without coins)'
      });

      for (let coinIndex = 1; coinIndex <= coins.length; coinIndex++) {
        for (let currentAmount = 1; currentAmount <= amount; currentAmount++) {
          const coin = coins[coinIndex - 1];
          let message = `Processing: Amount ${currentAmount} with coin ${coin}\n\n`;
          
          if (coin > currentAmount) {
            message += `Coin ${coin} > Amount ${currentAmount}\n→ Cannot use this coin\n→ Copy value from row above: ${matrix[coinIndex - 1][currentAmount]}`;
          } else {
            const exclude = matrix[coinIndex - 1][currentAmount];
            const include = 1 + matrix[coinIndex][currentAmount - coin];
            const result = Math.min(exclude, include);
            message += `Two choices:\n`;
            message += `   • Don't use coin ${coin}: ${exclude} coins\n`;
            message += `   • Use coin ${coin}: 1 + dp[${coinIndex}][${currentAmount - coin}] = 1 + ${matrix[coinIndex][currentAmount - coin]} = ${include} coins\n\n`;
            message += `Choose minimum: min(${exclude}, ${include}) = ${result}`;
          }

          steps.push({
            type: 'dp-fill',
            coinIndex,
            currentAmount,
            coin,
            message
          });
        }
      }

      const finalResult = matrix[coins.length][amount];
      steps.push({
        type: 'dp-result',
        message: finalResult === Infinity ? 
          'No solution possible!\n\nThe target amount cannot be made with the given coin denominations.' : 
          `DP table completed!\n\nMinimum coins needed: ${finalResult}\n\nNow let's reconstruct the solution by backtracking...`
      });

      return steps;
    }

    function generateCoinPickingSteps(coinsUsed, amount) {
      const steps = [];
      
      if (coinsUsed.length === 0) {
        steps.push({
          type: 'pick-init',
          message: 'No solution possible - cannot make the target amount with given coins',
          remainingAmount: amount,
          pickedCoins: []
        });
        return steps;
      }

      let remainingAmount = amount;

      steps.push({
        type: 'pick-init',
        message: `Backtracking to find optimal solution...\n\nStarting from dp[${coins.length}][${amount}] and working backwards to reconstruct which coins were used.`,
        remainingAmount,
        pickedCoins: []
      });

      coinsUsed.forEach((coin, index) => {
        remainingAmount -= coin;
        steps.push({
          type: 'pick-coin',
          coin,
          message: `Selected coin: ${coin}\n\nRemaining amount: ${amount} - ${coinsUsed.slice(0, index + 1).join(' - ')} = ${remainingAmount}`,
          remainingAmount,
          pickedCoins: coinsUsed.slice(0, index + 1)
        });
      });

      steps.push({
        type: 'pick-complete',
        message: `Solution found!\n\nUsed ${coinsUsed.length} coins: ${coinsUsed.join(' + ')} = ${amount}\n\nThis is the optimal solution with minimum number of coins.`,
        remainingAmount: 0,
        pickedCoins: coinsUsed
      });

      return steps;
    }

    function showStep() {
      clearHighlights();

      if (currentStep < dpSteps.length) {
        showDPStep(dpSteps[currentStep]);
      } else {
        const coinPickingIndex = currentStep - dpSteps.length;
        if (coinPickingIndex < coinPickingSteps.length) {
          showCoinPickingStep(coinPickingSteps[coinPickingIndex]);
        }
      }
    }

    function clearHighlights() {
      if (dpTableCells && dpTableCells.length > 0) {
        for (let i = 0; i < dpTableCells.length; i++) {
          for (let j = 0; j < dpTableCells[i].length; j++) {
            if (dpTableCells[i][j]) {
              dpTableCells[i][j].classList.remove('current-cell', 'reference-cell');
            }
          }
        }
      }

      const coinElements = document.querySelectorAll('.coin');
      for (let coin of coinElements) {
        coin.classList.remove('current-coin');
      }
    }

    function showDPStep(step) {
      document.getElementById('step-message').innerText = step.message;

      if (step.type === 'dp-init') {
      } else if (step.type === 'dp-fill') {
        const { coinIndex, currentAmount, coin } = step;
        
        if (dpTableCells[coinIndex] && dpTableCells[coinIndex][currentAmount]) {
          dpTableCells[coinIndex][currentAmount].classList.remove('hidden-cell');
          dpTableCells[coinIndex][currentAmount].classList.add('visible-cell', 'current-cell');

          if (coin > currentAmount) {
            if (dpTableCells[coinIndex - 1] && dpTableCells[coinIndex - 1][currentAmount]) {
              dpTableCells[coinIndex - 1][currentAmount].classList.add('reference-cell');
            }
          } else {
            if (dpTableCells[coinIndex - 1] && dpTableCells[coinIndex - 1][currentAmount]) {
              dpTableCells[coinIndex - 1][currentAmount].classList.add('reference-cell');
            }
            if (dpTableCells[coinIndex] && dpTableCells[coinIndex][currentAmount - coin]) {
              dpTableCells[coinIndex][currentAmount - coin].classList.add('reference-cell');
            }
          }
        }
      }
    }

    function showCoinPickingStep(step) {
      document.getElementById('step-message').innerText = step.message;

      const coinPickingElement = document.getElementById('coin-picking');
      coinPickingElement.innerHTML = '';

      const coinPickingDiv = document.createElement('div');
      coinPickingDiv.classList.add('coin-picking-container');
      coinPickingElement.appendChild(coinPickingDiv);

      const amountDisplay = document.createElement('p');
      amountDisplay.innerHTML = `<strong>Remaining Amount: ${step.remainingAmount}</strong>`;
      amountDisplay.style.fontSize = '18px';
      coinPickingDiv.appendChild(amountDisplay);

      if (step.pickedCoins && step.pickedCoins.length > 0) {
        const coinsDisplay = document.createElement('div');
        coinsDisplay.style.marginTop = '15px';
        
        step.pickedCoins.forEach((coin, index) => {
          const coinElement = document.createElement('div');
          coinElement.classList.add('coin');
          coinElement.innerText = coin;
          
          if (step.type === 'pick-coin' && index === step.pickedCoins.length - 1) {
            coinElement.classList.add('current-coin');
          }
          
          coinsDisplay.appendChild(coinElement);
        });
        
        coinPickingDiv.appendChild(coinsDisplay);
      }

      if (step.type === 'pick-complete') {
        const summaryElement = document.createElement('p');
        summaryElement.style.marginTop = '15px';
        summaryElement.style.fontWeight = 'bold';
        summaryElement.style.fontSize = '16px';
        summaryElement.style.color = '#28a745';
        summaryElement.innerText = `Final Answer: ${step.pickedCoins.length} coins`;
        coinPickingDiv.appendChild(summaryElement);
      }
    }

    function dpCoinChange(coins, amount) {
      const dpMatrix = Array(coins.length + 1)
        .fill()
        .map(() => Array(amount + 1).fill(Infinity));

      for (let i = 0; i <= coins.length; i++) {
        dpMatrix[i][0] = 0;
      }

      for (let coinIndex = 1; coinIndex <= coins.length; coinIndex++) {
        const coin = coins[coinIndex - 1];
        for (let currentAmount = 1; currentAmount <= amount; currentAmount++) {
          if (coin > currentAmount) {
            dpMatrix[coinIndex][currentAmount] = dpMatrix[coinIndex - 1][currentAmount];
          } else {
            dpMatrix[coinIndex][currentAmount] = Math.min(
              dpMatrix[coinIndex - 1][currentAmount],
              1 + dpMatrix[coinIndex][currentAmount - coin]
            );
          }
        }
      }

      const coinsUsed = [];
      let remainingAmount = amount;
      let coinIndex = coins.length;

      if (dpMatrix[coins.length][amount] === Infinity) {
        return { coinsUsed: [], matrix: dpMatrix };
      }

      while (remainingAmount > 0 && coinIndex > 0) {
        if (dpMatrix[coinIndex][remainingAmount] !== dpMatrix[coinIndex - 1][remainingAmount]) {
          coinsUsed.push(coins[coinIndex - 1]);
          remainingAmount -= coins[coinIndex - 1];
        } else {
          coinIndex--;
        }
      }

      return { coinsUsed, matrix: dpMatrix };
    }