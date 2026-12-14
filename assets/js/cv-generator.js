(function (global) {
    'use strict';

    var COLORS = {
        yellow: [245, 166, 10],
        charcoal: [48, 49, 51],
        sidebarLine: [90, 91, 94],
        bannerBg: [242, 243, 245],
        headingDark: [39, 40, 42],
        bodyDark: [75, 76, 80],
        mutedDark: [113, 113, 122],
        white: [255, 255, 255],
        sidebarText: [216, 218, 222],
        sidebarMuted: [168, 171, 178]
    };

    function getJsPDF() {
        if (global.jspdf && global.jspdf.jsPDF) return global.jspdf.jsPDF;
        if (typeof require === 'function') {
            try {
                var mod = require('./jspdf.umd.min.js');
                if (mod && mod.jsPDF) return mod.jsPDF;
            } catch (_) {}
        }
        throw new Error('jsPDF library is not loaded.');
    }

    function normalizeText(str) {
        return String(str || '')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/\*([^*]+)\*/g, '$1')
            .replace(/`([^`]+)`/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function classifySection(title) {
        var t = title.toLowerCase();
        if (t.includes('freelance')) return { kind: 'exclude', slot: 'none', order: 999 };
        if (t.includes('profile') || t.includes('perfil')) return { kind: 'profile', slot: 'main', order: 1 };
        if (t.includes('professional experience') || t.includes('experiencia profesional')) return { kind: 'entries', slot: 'main', order: 2 };
        if (t.includes('teaching') || t.includes('docente')) return { kind: 'entries', slot: 'main', order: 3 };
        if (t.includes('skills') || t.includes('habilidades')) return { kind: 'skills', slot: 'sidebar', order: 4 };
        if (t.includes('education') || t.includes('educaci')) return { kind: 'education', slot: 'sidebar', order: 5 };
        return { kind: 'entries', slot: 'main', order: 50 };
    }

    function parseMarkdownSections(markdownText) {
        var lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
        var rawSections = [];
        var current = null;

        lines.forEach(function (rawLine) {
            var headingMatch = rawLine.match(/^##\s+(.+?)\s*$/);
            if (headingMatch) {
                if (current) rawSections.push(current);
                current = { title: normalizeText(headingMatch[1]), lines: [] };
            } else if (current) {
                current.lines.push(rawLine);
            }
        });
        if (current) rawSections.push(current);

        return rawSections
            .map(function (sec, idx) {
                var meta = classifySection(sec.title);
                return {
                    title: sec.title,
                    lines: sec.lines,
                    kind: meta.kind,
                    slot: meta.slot,
                    order: meta.order,
                    index: idx
                };
            })
            .filter(function (sec) {
                return sec.kind !== 'exclude';
            })
            .sort(function (a, b) {
                if (a.order !== b.order) return a.order - b.order;
                return a.index - b.index;
            });
    }

    function parseEntryItems(lines) {
        var entries = [];
        var current = null;

        lines.forEach(function (rawLine) {
            var trimmed = rawLine.trim();
            if (!trimmed) return;

            var boldMatch = trimmed.match(/^\*\*(.+?)\*\*$/);
            if (boldMatch) {
                current = {
                    title: normalizeText(boldMatch[1]),
                    org: '',
                    date: '',
                    lines: []
                };
                entries.push(current);
                return;
            }

            if (!current) {
                current = { title: '', org: '', date: '', lines: [] };
                entries.push(current);
            }

            if (!current.org && trimmed.indexOf('|') !== -1 && !trimmed.startsWith('* ') && !trimmed.startsWith('- ')) {
                var parts = trimmed.split('|');
                current.org = normalizeText(parts[0]);
                current.date = normalizeText(parts.slice(1).join('|'));
                return;
            }

            if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
                current.lines.push({ type: 'bullet', text: normalizeText(trimmed.slice(2)) });
                return;
            }

            if (!current.org && current.lines.length === 0) {
                current.org = normalizeText(trimmed);
            } else {
                current.lines.push({ type: 'text', text: normalizeText(trimmed) });
            }
        });

        return entries;
    }

    function parseSkillItems(lines) {
        var skills = [];
        var pendingLabel = '';

        lines.forEach(function (rawLine) {
            var trimmed = rawLine.trim();
            if (!trimmed) return;

            var inlineMatch = trimmed.match(/^\*\*(.+?)\*\*\s+(.+)$/);
            if (inlineMatch) {
                skills.push({
                    label: normalizeText(inlineMatch[1]).replace(/:$/, ''),
                    items: normalizeText(inlineMatch[2])
                });
                pendingLabel = '';
                return;
            }

            var labelOnlyMatch = trimmed.match(/^\*\*(.+?)\*\*$/);
            if (labelOnlyMatch) {
                pendingLabel = normalizeText(labelOnlyMatch[1]).replace(/:$/, '');
                return;
            }

            skills.push({
                label: pendingLabel,
                items: normalizeText(trimmed)
            });
            pendingLabel = '';
        });

        if (pendingLabel) {
            skills.push({ label: pendingLabel, items: '' });
        }
        return skills;
    }

    function drawVectorIcon(doc, kind, cx, cy, rgb) {
        doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.setLineWidth(0.35);

        if (kind === 'user' || kind === 'profile') {
            doc.circle(cx, cy - 0.85, 0.85, 'F');
            doc.roundedRect(cx - 1.45, cy + 0.25, 2.9, 1.35, 0.65, 0.65, 'F');
        } else if (kind === 'briefcase' || kind === 'entries') {
            doc.roundedRect(cx - 1.55, cy - 0.85, 3.1, 2.15, 0.35, 0.35, 'F');
            doc.rect(cx - 0.75, cy - 1.45, 1.5, 0.65, 'S');
        } else if (kind === 'education') {
            doc.triangle(cx, cy - 1.45, cx - 1.9, cy - 0.35, cx + 1.9, cy - 0.35, 'F');
            doc.triangle(cx, cy + 0.7, cx - 1.9, cy - 0.35, cx + 1.9, cy - 0.35, 'F');
            doc.rect(cx - 1.0, cy + 0.3, 2.0, 0.9, 'F');
        } else if (kind === 'skills') {
            doc.line(cx - 1.5, cy - 0.9, cx + 1.5, cy - 0.9);
            doc.line(cx - 1.5, cy, cx + 1.5, cy);
            doc.line(cx - 1.5, cy + 0.9, cx + 1.5, cy + 0.9);
            doc.circle(cx - 0.5, cy - 0.9, 0.4, 'F');
            doc.circle(cx + 0.6, cy, 0.4, 'F');
            doc.circle(cx - 0.3, cy + 0.9, 0.4, 'F');
        } else if (kind === 'globe') {
            doc.circle(cx, cy, 1.4, 'S');
            doc.line(cx - 1.4, cy, cx + 1.4, cy);
            doc.line(cx, cy - 1.4, cx, cy + 1.4);
        } else if (kind === 'mail') {
            doc.rect(cx - 1.4, cy - 0.95, 2.8, 1.9, 'S');
            doc.line(cx - 1.4, cy - 0.95, cx, cy + 0.15);
            doc.line(cx + 1.4, cy - 0.95, cx, cy + 0.15);
        } else if (kind === 'link') {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(5.8);
            doc.setTextColor(rgb[0], rgb[1], rgb[2]);
            doc.text('in', cx, cy + 0.7, { align: 'center' });
        } else if (kind === 'art') {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(5.6);
            doc.setTextColor(rgb[0], rgb[1], rgb[2]);
            doc.text('A', cx, cy + 0.75, { align: 'center' });
        }
    }

    function loadProfileImageDataUrl(src) {
        if (typeof document === 'undefined' || typeof Image === 'undefined') {
            return Promise.resolve(null);
        }
        return new Promise(function (resolve) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function () {
                try {
                    var size = 360;
                    var canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    var ctx = canvas.getContext('2d');
                    if (!ctx) {
                        resolve(null);
                        return;
                    }

                    var center = size / 2;
                    var outerR = size / 2 - 2;
                    var innerR = outerR - 14;

                    ctx.clearRect(0, 0, size, size);

                    // White outer ring
                    ctx.beginPath();
                    ctx.arc(center, center, outerR, 0, Math.PI * 2);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fill();

                    // Clip and draw square-cropped photo inside
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(center, center, innerR, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();

                    var side = Math.min(img.width, img.height);
                    var sx = (img.width - side) / 2;
                    var sy = (img.height - side) / 2;
                    ctx.drawImage(img, sx, sy, side, side, center - innerR, center - innerR, innerR * 2, innerR * 2);
                    ctx.restore();

                    resolve(canvas.toDataURL('image/png'));
                } catch (_) {
                    resolve(null);
                }
            };
            img.onerror = function () {
                resolve(null);
            };
            img.src = src;
        });
    }

    function generateCVPdf(lang, markdownText, options) {
        var normalizedLang = lang === 'es' ? 'es' : 'en';
        var opts = options || {};
        var JsPDF = getJsPDF();
        var doc = new JsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'letter'
        });

        var pageWidth = doc.internal.pageSize.getWidth();
        var pageHeight = doc.internal.pageSize.getHeight();
        var sidebarWidth = 74;
        var sidebarLineX = 10.5;
        var sidebarTextX = 17;
        var sidebarTextWidth = 51;
        var mainLineX = 85.5;
        var mainTextX = 93;
        var mainRightMargin = 12;
        var mainContentWidth = pageWidth - mainTextX - mainRightMargin;
        var mainBottomLimit = pageHeight - 17;

        doc.setProperties({
            title: normalizedLang === 'es' ? 'CV - Luis Carlos Ealo' : 'Resume - Luis Carlos Ealo',
            subject: 'Curriculum Vitae',
            author: 'Luis Carlos Ealo',
            creator: 'EaloLab CV Generator'
        });

        function drawPageChrome(pageNum) {
            // Left dark charcoal sidebar
            doc.setFillColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
            doc.rect(0, 0, sidebarWidth, pageHeight, 'F');

            // Top-left yellow triangle & photo only on Page 1
            if (pageNum === 1) {
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.triangle(0, 0, sidebarWidth, 0, 0, 72, 'F');
            }

            // Left sidebar vertical timeline hairline
            doc.setDrawColor(COLORS.sidebarLine[0], COLORS.sidebarLine[1], COLORS.sidebarLine[2]);
            doc.setLineWidth(0.3);
            doc.line(sidebarLineX, pageNum === 1 ? 66 : 14, sidebarLineX, pageHeight - 12);

            // Profile photo on Page 1
            if (pageNum === 1) {
                var cx = 37;
                var cy = 36;
                var outerR = 23;
                var innerR = 21;

                if (opts.profileImage) {
                    var isPng = opts.profileImage.indexOf('data:image/png') === 0;
                    if (isPng) {
                        doc.addImage(opts.profileImage, 'PNG', cx - outerR, cy - outerR, outerR * 2, outerR * 2);
                    } else {
                        doc.setFillColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                        doc.circle(cx, cy, outerR, 'F');
                        doc.saveGraphicsState();
                        doc.circle(cx, cy, innerR, null);
                        doc.clip();
                        var fmt = opts.profileImage.indexOf('data:image/jpeg') === 0 || opts.profileImage.indexOf('data:image/jpg') === 0 ? 'JPEG' : 'PNG';
                        doc.addImage(opts.profileImage, fmt, cx - innerR, cy - innerR, innerR * 2, innerR * 2);
                        doc.restoreGraphicsState();
                    }
                } else {
                    doc.setFillColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    doc.circle(cx, cy, outerR, 'F');
                    doc.setFillColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
                    doc.circle(cx, cy, innerR, 'F');
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(22);
                    doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                    doc.text('LE', cx, cy + 3, { align: 'center' });
                }
            }

            // Right column vertical timeline hairline (full height)
            doc.setDrawColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
            doc.setLineWidth(0.32);
            doc.line(mainLineX, 0, mainLineX, pageHeight);

            // Bottom-right golden yellow triangle
            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.triangle(pageWidth, pageHeight, pageWidth - 22, pageHeight, pageWidth, pageHeight - 22, 'F');
        }

        // Start Page 1
        var currentPage = 1;
        drawPageChrome(1);

        // Page 1 Header Banner (right side)
        var bannerTop = 18;
        var bannerH = 29;
        doc.setFillColor(COLORS.bannerBg[0], COLORS.bannerBg[1], COLORS.bannerBg[2]);
        doc.rect(sidebarWidth, bannerTop, pageWidth - sidebarWidth, bannerH, 'F');

        // Redraw right timeline hairline over banner and add yellow header pill
        doc.setDrawColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
        doc.setLineWidth(0.32);
        doc.line(mainLineX, bannerTop, mainLineX, bannerTop + bannerH);
        doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
        doc.roundedRect(mainLineX - 1.1, bannerTop + 4.5, 2.2, 20, 1.1, 1.1, 'F');

        // Name: LUIS CARLOS (dark) + EALO (yellow)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20.5);
        doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
        var firstPart = 'LUIS CARLOS ';
        doc.text(firstPart, mainTextX, bannerTop + 12.5);
        var firstPartW = doc.getTextWidth(firstPart);
        doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
        doc.text('EALO', mainTextX + firstPartW, bannerTop + 12.5);

        // Subtitle
        var subtitle = normalizedLang === 'es'
            ? 'DESARROLLADOR DE VIDEOJUEGOS  •  ESPECIALISTA VR/AR  •  ARTISTA TÉCNICO SENIOR  •  ANIMADOR 3D  •  INGENIERO DE SISTEMAS'
            : 'GAME DEVELOPER  •  VR/AR SPECIALIST  •  TECHNICAL ARTIST  •  3D ANIMATOR  •  COMPUTER ENGINEER';
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
        var subLines = doc.splitTextToSize(subtitle, mainContentWidth);
        var subY = bannerTop + 18.8;
        subLines.forEach(function (line) {
            doc.text(line, mainTextX, subY);
            subY += 3.6;
        });

        var y = bannerTop + bannerH + 9;

        function nextPage() {
            doc.addPage();
            currentPage += 1;
            drawPageChrome(currentPage);
            y = 18;
        }

        function ensureMainSpace(neededMm) {
            if (y + neededMm > mainBottomLimit) {
                nextPage();
                return true;
            }
            return false;
        }

        function drawMainSectionHeader(title, iconKind) {
            ensureMainSpace(24);
            // Yellow vertical pill on timeline
            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.roundedRect(mainLineX - 1.05, y - 4.4, 2.1, 7.2, 1.05, 1.05, 'F');

            // Yellow circle icon badge
            doc.circle(mainTextX + 3.2, y - 0.8, 3.1, 'F');
            drawVectorIcon(doc, iconKind, mainTextX + 3.2, y - 0.8, COLORS.headingDark);

            // Section Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.8);
            doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
            doc.text(title.toUpperCase(), mainTextX + 8.5, y + 0.3);
            y += 7.2;
        }

        var sections = parseMarkdownSections(markdownText);
        var mainSections = sections.filter(function (s) { return s.slot === 'main'; });
        var educationSection = sections.find(function (s) { return s.kind === 'education'; });
        var skillsSection = sections.find(function (s) { return s.kind === 'skills'; });

        // Render Main Column Sections
        mainSections.forEach(function (sec) {
            var iconKind = sec.kind === 'profile' ? 'profile' : 'briefcase';
            drawMainSectionHeader(sec.title, iconKind);

            if (sec.kind === 'profile') {
                var paraBuffer = [];
                var flushProfile = function () {
                    if (!paraBuffer.length) return;
                    var text = normalizeText(paraBuffer.join(' '));
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.7);
                    doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
                    var wrapped = doc.splitTextToSize(text, mainContentWidth);
                    wrapped.forEach(function (line) {
                        ensureMainSpace(4.5);
                        doc.text(line, mainTextX, y);
                        y += 4.05;
                    });
                    y += 2;
                    paraBuffer = [];
                };

                sec.lines.forEach(function (rawLine) {
                    var trimmed = rawLine.trim();
                    if (!trimmed) flushProfile();
                    else paraBuffer.push(trimmed);
                });
                flushProfile();
                y += 3;
                return;
            }

            // Experience / Teaching entries
            var entries = parseEntryItems(sec.lines);
            entries.forEach(function (entry, idx) {
                var estimatedH = 14 + entry.lines.length * 4.5;
                ensureMainSpace(Math.min(estimatedH, 24));

                // Yellow dot on main timeline
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(mainLineX, y - 1.1, 1.15, 'F');

                // Date right-aligned on first line
                var dateWidth = 0;
                if (entry.date) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.2);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    dateWidth = doc.getTextWidth(entry.date) + 4;
                    doc.text(entry.date, pageWidth - mainRightMargin, y, { align: 'right' });
                }

                // Role title (uppercase bold)
                if (entry.title) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(9.1);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    var titleMaxW = mainContentWidth - dateWidth;
                    var titleLines = doc.splitTextToSize(entry.title.toUpperCase(), titleMaxW);
                    titleLines.forEach(function (tLine) {
                        doc.text(tLine, mainTextX, y);
                        y += 3.9;
                    });
                }

                // Organization / University (italic)
                if (entry.org) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(8.5);
                    doc.setTextColor(COLORS.mutedDark[0], COLORS.mutedDark[1], COLORS.mutedDark[2]);
                    var orgLines = doc.splitTextToSize(entry.org, mainContentWidth);
                    orgLines.forEach(function (oLine) {
                        ensureMainSpace(4);
                        doc.text(oLine, mainTextX, y);
                        y += 3.8;
                    });
                }

                y += 0.5;

                // Bullets and descriptions
                entry.lines.forEach(function (item) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.4);
                    if (item.type === 'bullet') {
                        var bLines = doc.splitTextToSize(item.text, mainContentWidth - 4.2);
                        ensureMainSpace(bLines.length * 3.8 + 1);
                        doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                        doc.text('•', mainTextX + 0.5, y);
                        doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
                        bLines.forEach(function (bLine) {
                            doc.text(bLine, mainTextX + 4.0, y);
                            y += 3.8;
                        });
                    } else {
                        var pLines = doc.splitTextToSize(item.text, mainContentWidth);
                        ensureMainSpace(pLines.length * 3.8 + 1);
                        doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
                        pLines.forEach(function (pLine) {
                            doc.text(pLine, mainTextX, y);
                            y += 3.8;
                        });
                    }
                });

                if (idx < entries.length - 1) y += 3.2;
            });

            y += 4;
        });

        // Helper functions for Dark Left Sidebar
        var totalPages = doc.getNumberOfPages();
        var sy = 69;

        function drawSidebarSectionHeader(title, iconKind) {
            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.roundedRect(sidebarLineX - 1.0, sy - 4.0, 2.0, 6.8, 1.0, 1.0, 'F');

            doc.setFillColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
            doc.circle(sidebarTextX + 2.5, sy - 0.6, 2.9, 'F');
            drawVectorIcon(doc, iconKind, sidebarTextX + 2.5, sy - 0.6, COLORS.charcoal);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
            doc.text(title.toUpperCase(), sidebarTextX + 7.5, sy + 0.4);
            sy += 7.2;
        }

        function drawSidebarDivider() {
            sy += 1.2;
            doc.setDrawColor(COLORS.sidebarLine[0], COLORS.sidebarLine[1], COLORS.sidebarLine[2]);
            doc.setLineWidth(0.3);
            if (typeof doc.setLineDashPattern === 'function') {
                doc.setLineDashPattern([1.2, 1.2], 0);
            }
            doc.line(sidebarTextX, sy, sidebarWidth - 6, sy);
            if (typeof doc.setLineDashPattern === 'function') {
                doc.setLineDashPattern([], 0);
            }
            sy += 6.5;
        }

        function drawContactSection() {
            var contactTitle = normalizedLang === 'es' ? 'CONTACTO' : 'CONTACT ME';
            drawSidebarSectionHeader(contactTitle, 'user');

            var contactItems = [
                { icon: 'globe', label: 'ealo.pro', url: 'https://ealo.pro' },
                { icon: 'mail', label: 'contact@ealo.pro', url: 'mailto:contact@ealo.pro' },
                { icon: 'link', label: 'linkedin.com/in/luiscarlosealo', url: 'https://www.linkedin.com/in/luiscarlosealo/' },
                { icon: 'art', label: 'ealo.artstation.com', url: 'https://ealo.artstation.com/' }
            ];

            contactItems.forEach(function (item) {
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 0.8, 1.0, 'F');

                doc.setFillColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                doc.circle(sidebarTextX + 1.8, sy - 0.8, 2.0, 'F');
                drawVectorIcon(doc, item.icon, sidebarTextX + 1.8, sy - 0.8, COLORS.charcoal);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8.0);
                doc.setTextColor(COLORS.sidebarText[0], COLORS.sidebarText[1], COLORS.sidebarText[2]);
                doc.textWithLink(item.label, sidebarTextX + 5.5, sy, { url: item.url });
                sy += 6.0;
            });
        }

        function measureEducationHeight(sec) {
            if (!sec) return 0;
            var entries = parseEntryItems(sec.lines);
            var h = 10;
            doc.setFontSize(8.2);
            entries.forEach(function (e) {
                h += doc.splitTextToSize(e.title.toUpperCase(), sidebarTextWidth).length * 3.7;
                if (e.org) h += doc.splitTextToSize(e.org, sidebarTextWidth).length * 3.6;
                e.lines.forEach(function (l) {
                    h += doc.splitTextToSize(l.text, sidebarTextWidth).length * 3.5;
                });
                h += 3.8;
            });
            return h;
        }

        function drawEducationSection(sec) {
            if (!sec) return;
            drawSidebarSectionHeader(sec.title, 'education');
            var entries = parseEntryItems(sec.lines);

            entries.forEach(function (entry, idx) {
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 1.0, 1.0, 'F');

                if (entry.title) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.3);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    var tLines = doc.splitTextToSize(entry.title.toUpperCase(), sidebarTextWidth);
                    tLines.forEach(function (tLine) {
                        doc.text(tLine, sidebarTextX, sy);
                        sy += 3.7;
                    });
                }

                if (entry.org) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.1);
                    doc.setTextColor(COLORS.sidebarText[0], COLORS.sidebarText[1], COLORS.sidebarText[2]);
                    var oLines = doc.splitTextToSize(entry.org, sidebarTextWidth);
                    oLines.forEach(function (oLine) {
                        doc.text(oLine, sidebarTextX, sy);
                        sy += 3.55;
                    });
                }

                entry.lines.forEach(function (l) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.6);
                    doc.setTextColor(COLORS.sidebarMuted[0], COLORS.sidebarMuted[1], COLORS.sidebarMuted[2]);
                    var lLines = doc.splitTextToSize(l.text, sidebarTextWidth);
                    lLines.forEach(function (line) {
                        doc.text(line, sidebarTextX, sy);
                        sy += 3.4;
                    });
                });

                if (idx < entries.length - 1) sy += 3.2;
            });
        }

        function measureSkillsHeight(sec) {
            if (!sec) return 0;
            var items = parseSkillItems(sec.lines);
            var h = 10;
            doc.setFontSize(7.9);
            items.forEach(function (skill) {
                if (skill.label) h += 3.6;
                if (skill.items) h += doc.splitTextToSize(skill.items, sidebarTextWidth).length * 3.5;
                h += 2.6;
            });
            return h;
        }

        function drawSkillsSection(sec) {
            if (!sec) return;
            drawSidebarSectionHeader(sec.title, 'skills');
            var skills = parseSkillItems(sec.lines);

            skills.forEach(function (skill, idx) {
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 0.9, 1.0, 'F');

                if (skill.label) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.1);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    doc.text(skill.label.toUpperCase(), sidebarTextX, sy);
                    sy += 3.6;
                }

                if (skill.items) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.8);
                    doc.setTextColor(COLORS.sidebarText[0], COLORS.sidebarText[1], COLORS.sidebarText[2]);
                    var sLines = doc.splitTextToSize(skill.items, sidebarTextWidth);
                    sLines.forEach(function (sLine) {
                        doc.text(sLine, sidebarTextX, sy);
                        sy += 3.45;
                    });
                }

                if (idx < skills.length - 1) sy += 2.6;
            });
        }

        // Draw Sidebar on Page 1 (and distribute to Page 2 if needed)
        doc.setPage(1);
        sy = 69;
        drawContactSection();

        if (educationSection) {
            drawSidebarDivider();
            drawEducationSection(educationSection);
        }

        if (skillsSection) {
            var skillsNeeded = measureSkillsHeight(skillsSection) + 8;
            if (totalPages === 1 && sy + skillsNeeded <= pageHeight - 12) {
                drawSidebarDivider();
                drawSkillsSection(skillsSection);
            } else {
                if (totalPages < 2) {
                    doc.addPage();
                    totalPages = doc.getNumberOfPages();
                    drawPageChrome(totalPages);
                }
                doc.setPage(2);
                sy = 20;
                drawSkillsSection(skillsSection);
            }
        }

        // Subtle page indicator in white column footer when multi-page
        if (totalPages > 1) {
            for (var p = 1; p <= totalPages; p++) {
                doc.setPage(p);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                doc.setTextColor(161, 161, 170);
                var label = (normalizedLang === 'es' ? 'Página ' : 'Page ') + p + ' / ' + totalPages;
                doc.text(label, mainTextX, pageHeight - 7);
            }
        }

        var filename = normalizedLang === 'es'
            ? 'CV_Luis_Carlos_Ealo_ES.pdf'
            : 'CV_Luis_Carlos_Ealo_EN.pdf';

        return { doc: doc, filename: filename };
    }

    async function downloadGeneratedCV() {
        var btn = document.getElementById('download-cv-btn');
        var icon = document.getElementById('download-cv-icon');
        var labelEl = btn ? btn.querySelector('[data-i18n="downloadCv"]') : null;
        var lang = typeof global.getCurrentLanguage === 'function'
            ? global.getCurrentLanguage()
            : (document.documentElement.lang === 'es' ? 'es' : 'en');
        var originalLabel = labelEl ? labelEl.textContent : '';
        var originalIconClass = icon ? icon.className : '';

        try {
            if (btn) btn.disabled = true;
            if (icon) icon.className = 'fa-solid fa-spinner fa-spin text-brand';
            if (labelEl) labelEl.textContent = lang === 'es' ? 'Generando PDF...' : 'Generating PDF...';

            var mdPath = lang === 'es' ? 'content/es/home.md' : 'content/home.md';
            var results = await Promise.all([
                fetch(mdPath, { cache: 'no-store' }),
                loadProfileImageDataUrl('media/profile.jpg')
            ]);

            var response = results[0];
            var profileImage = results[1];
            if (!response.ok) throw new Error('Could not load ' + mdPath);
            var markdown = await response.text();

            var pdfResult = generateCVPdf(lang, markdown, { profileImage: profileImage });
            pdfResult.doc.save(pdfResult.filename);
        } catch (err) {
            console.error('Error generating CV PDF:', err);
            window.open('assets/CV_Luis_Carlos_Ealo.pdf', '_blank');
        } finally {
            if (btn) btn.disabled = false;
            if (icon) icon.className = originalIconClass;
            if (labelEl) labelEl.textContent = originalLabel;
        }
    }

    global.generateCVPdf = generateCVPdf;
    global.downloadGeneratedCV = downloadGeneratedCV;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            generateCVPdf: generateCVPdf,
            parseMarkdownSections: parseMarkdownSections,
            normalizeText: normalizeText
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);
