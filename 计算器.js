// Create a function to evaluate the input expression
function calculate(expression) {
    try {
        // 预处理表达式，支持 ^、log、ln、exp、%
        let expr = expression
            .replace(/\^/g, '**') // 指数运算
            .replace(/log\s*\(([^)]+)\)/gi, 'Math.log10($1)') // log10
            .replace(/ln\s*\(([^)]+)\)/gi, 'Math.log($1)') // ln
            .replace(/exp\s*\(([^)]+)\)/gi, 'Math.exp($1)'); // exp
        // 支持模运算 %
        // eval本身支持%，但为安全可进一步限制
        // 只允许数字、运算符、括号、Math对象
        if (/[^0-9+\-*/%.()Mathloginepx\s]/i.test(expr)) {
            return 'Error: 包含非法字符';
        }
        // 允许Math对象
        expr = expr.replace(/Math\.(log10|log|exp)/g, (m) => m);
        // eslint-disable-next-line no-eval
        let result = eval(expr);
        if (typeof result === 'number' && !isNaN(result)) {
            return result;
        } else {
            return 'Error: 结果无效';
        }
    } catch (error) {
        return 'Error: 表达式有误';
    }
}

// Get the input from the user
const input = prompt('Enter an expression:');

// Calculate the result
const result = calculate(input);

// Display the result
console.log('Result:', result);