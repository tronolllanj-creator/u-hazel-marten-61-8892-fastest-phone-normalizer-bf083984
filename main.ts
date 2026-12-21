const fs = require('node:fs');
const readdirSync = fs.readdirSync;
const readFileSync = fs.readFileSync;
const writeFileSync = fs.writeFileSync;

const inputList = readdirSync('/input/');
const inputName = inputList[0];
const inputPath = '/input/' + inputName;
const inputBuf = readFileSync(inputPath);

const inputLength = inputBuf.length;
const outCap = inputLength * 9 + 32;
const outBuf = Buffer.allocUnsafe(outCap);
let outPos = 0;

const callingTable = new Int32Array(1000);
const pairs = [
    1, 1024,
    20, 34560,
    27, 33280,
    30, 1024,
    31, 33280,
    32, 33536,
    33, 33280,
    34, 512,
    39, 4032,
    40, 33280,
    41, 33280,
    44, 34304,
    45, 256,
    46, 33664,
    47, 256,
    48, 512,
    49, 36800,
    51, 33536,
    52, 1024,
    55, 35840,
    56, 512,
    60, 34560,
    61, 33280,
    64, 34560,
    65, 256,
    66, 33536,
    81, 34304,
    82, 34560,
    84, 34304,
    86, 35840,
    90, 33792,
    91, 33792,
    92, 34304,
    94, 33280,
    212, 33280,
    234, 34048,
    254, 33280,
    351, 512,
    353, 33664,
    380, 33280,
    420, 512,
    852, 256,
    886, 33536,
    966, 33280,
    971, 33536,
    972, 33536
];

let pIdx = 0;
while (pIdx < pairs.length) {
    let kCode = pairs[pIdx];
    let vMask = pairs[pIdx + 1];
    callingTable[kCode] = vMask;
    pIdx = pIdx + 2;
}

const digits = new Uint8Array(128);
let lineStart = 0;

while (lineStart < inputLength) {
    let lineEnd = inputBuf.indexOf(10, lineStart);
    if (lineEnd === -1) {
        lineEnd = inputLength;
    }
    let actualEnd = lineEnd;
    if (actualEnd > lineStart) {
        if (inputBuf[actualEnd - 1] === 13) {
            actualEnd = actualEnd - 1;
        }
    }

    let dCount = 0;
    let plusSeen = false;
    let valid = true;
    let tailFound = false;
    let bIdx = lineStart;

    while (bIdx < actualEnd) {
        let b = inputBuf[bIdx];
        if (b >= 48 && b <= 57) {
            digits[dCount] = b - 48;
            dCount = dCount + 1;
            bIdx = bIdx + 1;
            continue;
        }
        if (b === 43) {
            if (plusSeen || dCount > 0) {
                valid = false;
                break;
            }
            plusSeen = true;
            bIdx = bIdx + 1;
            continue;
        }
        if (b === 32 || b === 9 || b === 45 || b === 46 || b === 47 || b === 40 || b === 41) {
            bIdx = bIdx + 1;
            continue;
        }
        if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122) || b === 35) {
            tailFound = true;
            break;
        }
        valid = false;
        break;
    }

    if (valid && tailFound) {
        let tailStart = bIdx;
        let firstB = inputBuf[tailStart];
        let lowFirstB = firstB | 32;
        let matchedTail = false;

        if (firstB === 35) {
            tailStart = tailStart + 1;
            matchedTail = true;
        } else if (lowFirstB === 120) {
            tailStart = tailStart + 1;
            matchedTail = true;
        } else if (lowFirstB === 101) {
            let remLen = actualEnd - tailStart;
            if (remLen >= 9) {
                let matchExt = (
                    (inputBuf[tailStart] | 32) === 101 &&
                    (inputBuf[tailStart + 1] | 32) === 120 &&
                    (inputBuf[tailStart + 2] | 32) === 116 &&
                    (inputBuf[tailStart + 3] | 32) === 101 &&
                    (inputBuf[tailStart + 4] | 32) === 110 &&
                    (inputBuf[tailStart + 5] | 32) === 115 &&
                    (inputBuf[tailStart + 6] | 32) === 105 &&
                    (inputBuf[tailStart + 7] | 32) === 111 &&
                    (inputBuf[tailStart + 8] | 32) === 110
                );
                if (matchExt) {
                    tailStart = tailStart + 9;
                    matchedTail = true;
                }
            }
            if (!matchedTail && remLen >= 3) {
                let matchShort = (
                    (inputBuf[tailStart] | 32) === 101 &&
                    (inputBuf[tailStart + 1] | 32) === 120 &&
                    (inputBuf[tailStart + 2] | 32) === 116
                );
                if (matchShort) {
                    tailStart = tailStart + 3;
                    matchedTail = true;
                    if (tailStart < actualEnd && inputBuf[tailStart] === 46) {
                        tailStart = tailStart + 1;
                    }
                }
            }
        }

        if (!matchedTail) {
            valid = false;
        } else {
            while (tailStart < actualEnd) {
                let tb = inputBuf[tailStart];
                if (tb === 32 || tb === 9) {
                    tailStart = tailStart + 1;
                } else {
                    break;
                }
            }
            let tailDigits = 0;
            while (tailStart < actualEnd) {
                let tb = inputBuf[tailStart];
                if (tb >= 48 && tb <= 57) {
                    tailDigits = tailDigits + 1;
                    tailStart = tailStart + 1;
                } else {
                    break;
                }
            }
            if (tailDigits < 1 || tailDigits > 6) {
                valid = false;
            } else {
                while (tailStart < actualEnd) {
                    let tb = inputBuf[tailStart];
                    if (tb === 32 || tb === 9) {
                        tailStart = tailStart + 1;
                    } else {
                        break;
                    }
                }
                if (tailStart !== actualEnd) {
                    valid = false;
                }
            }
        }
    }

    if (valid && dCount === 0) {
        valid = false;
    }

    if (valid) {
        let sIndex = 0;
        let isNA = false;

        if (plusSeen) {
            sIndex = 0;
        } else if (digits[0] === 0) {
            if (dCount >= 2 && digits[1] === 0) {
                sIndex = 2;
            } else if (dCount >= 3 && digits[1] === 1 && digits[2] === 1) {
                sIndex = 3;
            } else {
                valid = false;
            }
        } else if (dCount === 10 && digits[0] >= 2) {
            isNA = true;
        } else {
            sIndex = 0;
        }

        if (valid) {
            if (isNA) {
                outBuf[outPos] = 43;
                outBuf[outPos + 1] = 49;
                let naIdx = 0;
                while (naIdx < 10) {
                    outBuf[outPos + 2 + naIdx] = digits[naIdx] + 48;
                    naIdx = naIdx + 1;
                }
                outPos = outPos + 12;
                outBuf[outPos] = 10;
                outPos = outPos + 1;
            } else {
                if (digits[sIndex] === 0) {
                    valid = false;
                } else {
                    let matchedCodeLen = 0;
                    let entryVal = 0;

                    if (digits[sIndex] === 1) {
                        matchedCodeLen = 1;
                        entryVal = callingTable[1];
                    } else if (sIndex + 1 < dCount) {
                        let code2 = digits[sIndex] * 10 + digits[sIndex + 1];
                        let val2 = callingTable[code2];
                        if (val2 !== 0) {
                            matchedCodeLen = 2;
                            entryVal = val2;
                        } else if (sIndex + 2 < dCount) {
                            let code3 = digits[sIndex] * 100 + digits[sIndex + 1] * 10 + digits[sIndex + 2];
                            let val3 = callingTable[code3];
                            if (val3 !== 0) {
                                matchedCodeLen = 3;
                                entryVal = val3;
                            }
                        }
                    }

                    if (matchedCodeLen === 0) {
                        valid = false;
                    } else {
                        let origNatStart = sIndex + matchedCodeLen;
                        let finalNatStart = origNatStart;
                        let hasTrunkBit = (entryVal & 32768) !== 0;

                        if (hasTrunkBit && finalNatStart < dCount && digits[finalNatStart] === 0) {
                            finalNatStart = finalNatStart + 1;
                        }

                        let natLen = dCount - finalNatStart;
                        let bitMask = entryVal & 32767;
                        let lengthAllowed = (natLen >= 6 && natLen <= 11) && ((bitMask & (1 << natLen)) !== 0);

                        if (!lengthAllowed) {
                            valid = false;
                        } else {
                            let firstNatDigit = digits[finalNatStart];
                            let codeValForCheck = digits[sIndex];
                            if (matchedCodeLen >= 2) {
                                codeValForCheck = digits[sIndex] * 10 + digits[sIndex + 1];
                            }
                            if (matchedCodeLen === 3) {
                                codeValForCheck = digits[sIndex] * 100 + digits[sIndex + 1] * 10 + digits[sIndex + 2];
                            }

                            if (codeValForCheck === 1) {
                                if (firstNatDigit < 2) {
                                    valid = false;
                                }
                            } else if (codeValForCheck !== 39) {
                                if (firstNatDigit === 0) {
                                    valid = false;
                                }
                            }

                            if (valid) {
                                outBuf[outPos] = 43;
                                outPos = outPos + 1;

                                let cCopy = sIndex;
                                while (cCopy < origNatStart) {
                                    outBuf[outPos] = digits[cCopy] + 48;
                                    outPos = outPos + 1;
                                    cCopy = cCopy + 1;
                                }

                                let nCopy = finalNatStart;
                                while (nCopy < dCount) {
                                    outBuf[outPos] = digits[nCopy] + 48;
                                    outPos = outPos + 1;
                                    nCopy = nCopy + 1;
                                }

                                outBuf[outPos] = 10;
                                outPos = outPos + 1;
                            }
                        }
                    }
                }
            }
        }
    }

    if (!valid) {
        outBuf[outPos] = 73;
        outBuf[outPos + 1] = 78;
        outBuf[outPos + 2] = 86;
        outBuf[outPos + 3] = 65;
        outBuf[outPos + 4] = 76;
        outBuf[outPos + 5] = 73;
        outBuf[outPos + 6] = 68;
        outBuf[outPos + 7] = 10;
        outPos = outPos + 8;
    }

    lineStart = lineEnd + 1;
}

const finalOut = outBuf.subarray(0, outPos);
let stemLen = inputName.length - 2;
let outStem = inputName.substring(0, stemLen);
let outFileName = outStem + 'out';
let outPath = '/output/' + outFileName;
writeFileSync(outPath, finalOut);
