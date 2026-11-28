/**
 * PDF & Text Parser Khusus Kisi-kisi & Soal Universitas Terbuka (UT)
 * v2.1 Update:
 * - Pembersihan otomatis watermark / iklan:
 *   "Latihan soal By. Tata Tiktok @Taataa00_00 Wa. 085745040692 Rp. 20.000/matkul"
 * - Deteksi opsi pilgan bercentang (✓, ✔, √, ☑, [v], (v), dll)
 * - Deteksi kunci jawaban & pembahasan di bawah soal
 */

class UTPDFParser {
    constructor() {
        // Simbol centang umum dalam PDF dan dokumen
        this.checkmarkRegex = /[✓✔√☑]|\[[vVxX\u2713\u2714]\]|\([vVxX\u2713\u2714]\)|\(benar\)|\bbenar\b|\(kunci\)/i;

        // Regex untuk menghapus watermark / promosi pihak ketiga
        this.watermarkRegex = /(?:Latihan\s+soal\s+)?By\.?\s*Tata[^\n]*|\bTiktok\s*@?Taataa00_00[^\n]*|\bWa\.?\s*085745040692[^\n]*|\bRp\.?\s*20\.?000(?:\s*\/\s*matkul)?[^\n]*|@?Taataa00_00|\b085745040692\b|Rp\.?\s*20\.?000\/matkul/gi;
    }

    /**
     * Ekstraksi teks dari file PDF menggunakan PDF.js
     * @param {File|ArrayBuffer} fileData 
     * @param {Function} onProgress Callback progress (current, total)
     * @returns {Promise<string>}
     */
    async extractTextFromPDF(fileData, onProgress = null) {
        if (typeof pdfjsLib === 'undefined') {
            throw new Error('Library PDF.js belum dimuat. Pastikan koneksi internet aktif atau muat pdf.js.');
        }

        let arrayBuffer;
        if (fileData instanceof File) {
            arrayBuffer = await fileData.arrayBuffer();
        } else {
            arrayBuffer = fileData;
        }

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;
        let fullText = '';

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
            if (onProgress) {
                onProgress(pageNum, numPages);
            }
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            
            // Urutkan item teks berdasarkan koordinat Y (atas ke bawah), lalu X (kiri ke kanan)
            const items = textContent.items;
            if (!items || items.length === 0) continue;

            // Kelompokkan teks per baris berdasarkan posisi Y mendekati
            const lines = [];
            let currentLine = [];
            let lastY = null;

            for (const item of items) {
                if (!item.str || item.str.trim() === '') continue;
                const y = Math.round(item.transform[5]);
                
                if (lastY === null || Math.abs(y - lastY) > 4) {
                    if (currentLine.length > 0) {
                        lines.push(currentLine.map(t => t.str).join(' '));
                    }
                    currentLine = [item];
                    lastY = y;
                } else {
                    currentLine.push(item);
                }
            }
            if (currentLine.length > 0) {
                lines.push(currentLine.map(t => t.str).join(' '));
            }

            // Bersihkan teks halaman dari header/footer dan watermark
            const cleanLines = this.filterPageArtifacts(lines);
            fullText += cleanLines.join('\n') + '\n\n';
        }

        return fullText;
    }

    /**
     * Bersihkan baris teks dari artefak umum, nomor halaman, dan watermark iklan
     */
    filterPageArtifacts(lines) {
        return lines.filter(line => {
            const trim = line.trim();

            // 1. Filter Watermark Iklan By Tata / Tiktok / Wa 085745040692
            if (this.isWatermarkLine(trim)) return false;

            // 2. Lewati nomor halaman murni seperti "Halaman 1", "- 12 -", "Page 1 of 40"
            if (/^(?:halaman|page|\-)\s*\d+(\s*(?:dari|of|\-)\s*\d+)?$/i.test(trim)) return false;
            if (/^\d{1,3}\s*$/i.test(trim) && trim.length <= 3) return false;
            if (/^KISI-KISI\s+UAS\s+UT/i.test(trim) && trim.length < 35) return false;

            return true;
        });
    }

    /**
     * Cek apakah suatu baris merupakan teks watermark iklan
     */
    isWatermarkLine(text) {
        if (!text) return false;
        const lower = text.toLowerCase();
        if (lower.includes('taataa00_00')) return true;
        if (lower.includes('085745040692')) return true;
        if (lower.includes('20.000/matkul') || lower.includes('20000/matkul')) return true;
        if (lower.includes('by. tata') || lower.includes('by tata')) return true;
        if (lower.includes('latihan soal by') && lower.includes('tata')) return true;
        return false;
    }

    /**
     * Membersihkan teks dari sisa-sisa watermark di dalam kalimat
     */
    cleanWatermarkText(text) {
        if (!text) return '';
        let cleaned = text.replace(this.watermarkRegex, '');
        // Bersihkan variasi tambahan
        cleaned = cleaned.replace(/Latihan\s+soal\s+By\.?\s*Tata/gi, '');
        cleaned = cleaned.replace(/Tiktok\s*@?Taataa00_00/gi, '');
        cleaned = cleaned.replace(/Wa\.?\s*085745040692/gi, '');
        cleaned = cleaned.replace(/Rp\.?\s*20\.?000\s*\/?\s*matkul/gi, '');
        cleaned = cleaned.replace(/\s+/g, ' ').trim();
        return cleaned;
    }

    /**
     * Parse teks mentah menjadi daftar soal terstruktur
     * @param {string} rawText
     * @returns {Array<Object>}
     */
    parseQuestions(rawText) {
        if (!rawText || !rawText.trim()) return [];

        // Normalisasi spasi dan baris baru
        let normalizedText = rawText
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n')
            .replace(/\t/g, ' ');

        // Hapus sisa watermark di seluruh teks
        normalizedText = this.cleanWatermarkText(normalizedText);

        // Cari batas-batas tiap nomor soal
        // Contoh: "1.", "1)", "Soal 1.", "No. 1", "01."
        const questionStartRegex = /(?:^|\n)\s*(?:(?:Soal|No\.?)\s*)?([0-9]{1,3})[\.\)]\s+/gi;
        
        const questionMatches = [];
        let match;
        while ((match = questionStartRegex.exec(normalizedText)) !== null) {
            questionMatches.push({
                index: match.index,
                number: parseInt(match[1], 10),
                fullMatchLength: match[0].length
            });
        }

        // Jika pola penomoran standar tidak cukup, coba cari pola fallback
        if (questionMatches.length === 0) {
            return this.fallbackParse(normalizedText);
        }

        const questions = [];

        for (let i = 0; i < questionMatches.length; i++) {
            const current = questionMatches[i];
            const next = questionMatches[i + 1];

            const blockText = next 
                ? normalizedText.substring(current.index, next.index)
                : normalizedText.substring(current.index);

            const parsedQuestion = this.parseSingleQuestionBlock(blockText, current.number);
            if (parsedQuestion) {
                questions.push(parsedQuestion);
            }
        }

        return questions;
    }

    /**
     * Memproses satu blok teks soal untuk mengekstrak pertanyaan, opsi, kunci, dan pembahasan
     */
    parseSingleQuestionBlock(blockText, questionNumber) {
        let text = blockText.trim();

        // 1. Bersihkan prefix nomor awal: e.g. "1. " atau "Soal 1) "
        text = text.replace(/^(?:(?:Soal|No\.?)\s*)?[0-9]{1,3}[\.\)]\s+/i, '');

        let correctAnswer = null;
        let pembahasan = '';

        // 2. Cek apakah ada Kunci Jawaban di bagian bawah blok
        const kunciRegex = /(?:kunci\s*jawaban|kunci|jawaban\s*benar|jawaban|kunci\s*soal)\s*(?:no\.?\s*\d+)?\s*[:\-=]\s*([A-Ea-e])/i;
        const kunciMatch = text.match(kunciRegex);
        if (kunciMatch) {
            correctAnswer = kunciMatch[1].toUpperCase();
        }

        // 3. Cek apakah ada Pembahasan / Penjelasan
        const pembRegex = /(?:pembahasan|penjelasan|petunjuk(?:\s*jawaban)?|alasan|ulasan)\s*[:\-=]\s*([\s\S]+?)$/i;
        const pembMatch = text.match(pembRegex);
        if (pembMatch) {
            pembahasan = this.cleanWatermarkText(pembMatch[1].trim());
            text = text.substring(0, text.search(pembRegex)).trim();
        }

        // Hapus teks Kunci Jawaban dari string pertanyaan & opsi agar rapi
        if (kunciMatch) {
            text = text.replace(kunciRegex, '').trim();
        }

        // 4. Ekstrak Opsi Pilihan Ganda (A, B, C, D, dan opsional E)
        const optionRegex = /(?:^|\n)\s*([✓✔√☑]|\[[vVxX\u2713\u2714]\]|\([vVxX\u2713\u2714]\))?\s*([A-Ea-e])[\.\)]\s*([\s\S]*?)(?=(?:\n\s*(?:[✓✔√☑]|\[[vVxX\u2713\u2714]\]|\([vVxX\u2713\u2714]\))?\s*[A-Ea-e][\.\)]|$))/gi;

        const options = [];
        let firstOptionIndex = -1;
        let optMatch;

        while ((optMatch = optionRegex.exec(text)) !== null) {
            if (firstOptionIndex === -1) {
                firstOptionIndex = optMatch.index;
            }

            const prefixSymbol = optMatch[1] || '';
            const optLetter = optMatch[2].toUpperCase();
            let optText = (optMatch[3] || '').trim();

            // Cek apakah opsi ini memiliki tanda centang / benar
            let hasCheckmark = false;
            if (prefixSymbol && this.checkmarkRegex.test(prefixSymbol)) {
                hasCheckmark = true;
            } else if (this.checkmarkRegex.test(optText)) {
                hasCheckmark = true;
                optText = optText.replace(this.checkmarkRegex, '').trim();
            }

            // Bersihkan watermark dari teks opsi
            optText = this.cleanWatermarkText(optText);
            optText = optText.replace(/^[\-\:\.]\s*/, '').trim();

            if (hasCheckmark && !correctAnswer) {
                correctAnswer = optLetter;
            }

            options.push({
                key: optLetter,
                text: optText,
                isCheckmarked: hasCheckmark
            });
        }

        // Jika opsi tidak ditemukan dengan baris baru, coba opsi sebaris
        if (options.length === 0) {
            const inlineOptionRegex = /\b([A-Ea-e])[\.\)]\s+([^A-Ea-e\.\)]+?)(?=\s+[A-Ea-e][\.\)]|$)/g;
            let inlineMatch;
            while ((inlineMatch = inlineOptionRegex.exec(text)) !== null) {
                if (firstOptionIndex === -1) {
                    firstOptionIndex = inlineMatch.index;
                }
                const optLetter = inlineMatch[1].toUpperCase();
                let optText = inlineMatch[2].trim();

                let hasCheckmark = false;
                if (this.checkmarkRegex.test(optText)) {
                    hasCheckmark = true;
                    optText = optText.replace(this.checkmarkRegex, '').trim();
                }

                optText = this.cleanWatermarkText(optText);

                if (hasCheckmark && !correctAnswer) {
                    correctAnswer = optLetter;
                }

                options.push({
                    key: optLetter,
                    text: optText,
                    isCheckmarked: hasCheckmark
                });
            }
        }

        // Bagian pertanyaan adalah teks sebelum opsi pertama
        let questionText = firstOptionIndex !== -1 
            ? text.substring(0, firstOptionIndex).trim() 
            : text.trim();

        // Bersihkan watermark dan whitespace berulang
        questionText = this.cleanWatermarkText(questionText);

        if (options.length < 2 && questionText.length < 5) {
            return null;
        }

        const formattedOptions = {};
        options.forEach(opt => {
            formattedOptions[opt.key] = opt.text;
        });

        const keys = Object.keys(formattedOptions).sort();

        return {
            id: questionNumber || Date.now() + Math.random(),
            number: questionNumber,
            question: questionText || `Soal Nomor ${questionNumber}`,
            options: formattedOptions,
            keys: keys,
            correctAnswer: correctAnswer || null,
            pembahasan: pembahasan || 'Belum ada pembahasan khusus untuk soal ini.',
            status: correctAnswer ? 'valid' : 'needs_review'
        };
    }

    /**
     * Fallback parser untuk format teks alternatif
     */
    fallbackParse(text) {
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const questions = [];
        let currentQ = null;

        for (const line of lines) {
            if (this.isWatermarkLine(line)) continue;

            const qMatch = line.match(/^([0-9]{1,3})[\.\)]\s*(.*)/);
            if (qMatch) {
                if (currentQ) questions.push(this.finalizeQuestion(currentQ));
                currentQ = {
                    number: parseInt(qMatch[1], 10),
                    question: this.cleanWatermarkText(qMatch[2] || ''),
                    options: {},
                    correctAnswer: null,
                    pembahasan: ''
                };
                continue;
            }

            const optMatch = line.match(/^([✓✔√☑]|\[v\]|\(v\))?\s*([A-Ea-e])[\.\)]\s*(.*)/i);
            if (optMatch && currentQ) {
                const key = optMatch[2].toUpperCase();
                let optText = optMatch[3] || '';
                if (optMatch[1] || this.checkmarkRegex.test(optText)) {
                    currentQ.correctAnswer = key;
                    optText = optText.replace(this.checkmarkRegex, '').trim();
                }
                currentQ.options[key] = this.cleanWatermarkText(optText);
                continue;
            }

            const kunciMatch = line.match(/(?:kunci|jawaban)\s*[:\-=]\s*([A-Ea-e])/i);
            if (kunciMatch && currentQ) {
                currentQ.correctAnswer = kunciMatch[1].toUpperCase();
                continue;
            }

            const pembMatch = line.match(/(?:pembahasan|penjelasan)\s*[:\-=]\s*(.*)/i);
            if (pembMatch && currentQ) {
                currentQ.pembahasan = this.cleanWatermarkText(pembMatch[1]);
                continue;
            }

            if (currentQ) {
                if (Object.keys(currentQ.options).length === 0) {
                    currentQ.question += ' ' + this.cleanWatermarkText(line);
                } else if (currentQ.pembahasan) {
                    currentQ.pembahasan += ' ' + this.cleanWatermarkText(line);
                }
            }
        }

        if (currentQ) {
            questions.push(this.finalizeQuestion(currentQ));
        }

        return questions;
    }

    finalizeQuestion(q) {
        return {
            id: q.number || Date.now(),
            number: q.number,
            question: q.question.trim(),
            options: q.options,
            keys: Object.keys(q.options).sort(),
            correctAnswer: q.correctAnswer,
            pembahasan: q.pembahasan.trim() || 'Belum ada pembahasan khusus.',
            status: q.correctAnswer ? 'valid' : 'needs_review'
        };
    }
}

// Ekspor ke window jika di browser
if (typeof window !== 'undefined') {
    window.UTPDFParser = UTPDFParser;
}
