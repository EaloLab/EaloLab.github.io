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

    var SECTION_LABELS = {
        en: {
            profile: 'PROFESSIONAL PROFILE',
            experience: 'PROFESSIONAL EXPERIENCE',
            teaching: 'TEACHING AND RESEARCH EXPERIENCE',
            skills: 'SKILLS',
            education: 'EDUCATION',
            contact: 'CONTACT ME',
            publications: 'PUBLICATIONS',
            projects: 'FEATURED PROJECTS',
            watchVideo: 'Watch on YouTube'
        },
        es: {
            profile: 'PERFIL PROFESIONAL',
            experience: 'EXPERIENCIA PROFESIONAL',
            teaching: 'EXPERIENCIA DOCENTE E INVESTIGATIVA',
            skills: 'HABILIDADES',
            education: 'EDUCACIÓN',
            contact: 'CONTACTO',
            publications: 'PUBLICACIONES',
            projects: 'PROYECTOS DESTACADOS',
            watchVideo: 'Ver en YouTube'
        }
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

    function getJsYaml() {
        if (global.jsyaml && typeof global.jsyaml.load === 'function') return global.jsyaml;
        if (typeof require === 'function') {
            try {
                var mod = require('./js-yaml.min.js');
                if (mod && typeof mod.load === 'function') return mod;
            } catch (_) {}
        }
        throw new Error('js-yaml library is not loaded.');
    }

    function pick(obj, key, lang) {
        if (!obj) return '';
        if (obj[key + '_' + lang] !== undefined) return String(obj[key + '_' + lang] || '').trim();
        if (obj[key + '_en'] !== undefined) return String(obj[key + '_en'] || '').trim();
        if (obj[key + '_es'] !== undefined) return String(obj[key + '_es'] || '').trim();
        return String(obj[key] || '').trim();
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
        } else if (kind === 'portfolio') {
            doc.roundedRect(cx - 1.15, cy - 0.6, 2.3, 1.55, 0.25, 0.25, 'F');
            doc.rect(cx - 0.55, cy - 1.05, 1.1, 0.45, 'S');
        } else if (kind === 'book') {
            doc.rect(cx - 1.35, cy - 1.15, 2.7, 2.3, 'S');
            doc.line(cx, cy - 1.15, cx, cy + 1.15);
            doc.line(cx - 0.95, cy - 0.4, cx - 0.35, cy - 0.4);
            doc.line(cx + 0.35, cy - 0.4, cx + 0.95, cy - 0.4);
            doc.line(cx - 0.95, cy + 0.3, cx - 0.35, cy + 0.3);
            doc.line(cx + 0.35, cy + 0.3, cx + 0.95, cy + 0.3);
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

                    ctx.beginPath();
                    ctx.arc(center, center, outerR, 0, Math.PI * 2);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fill();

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

    function generateCVPdf(lang, homeDataOrYaml, options) {
        var normalizedLang = lang === 'es' ? 'es' : 'en';
        var labels = SECTION_LABELS[normalizedLang];
        var data = typeof homeDataOrYaml === 'string'
            ? (getJsYaml().load(homeDataOrYaml) || {})
            : (homeDataOrYaml || {});
        var opts = options || {};
        var mode = opts.mode === 'academic' ? 'academic' : 'tech';
        var academicData = typeof opts.academicData === 'string'
            ? (getJsYaml().load(opts.academicData) || {})
            : (opts.academicData || null);
        var portfolioData = typeof opts.portfolioData === 'string'
            ? (getJsYaml().load(opts.portfolioData) || {})
            : (opts.portfolioData || null);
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
            title: mode === 'academic'
                ? (normalizedLang === 'es' ? 'CV Académico - Luis Carlos Ealo' : 'Academic CV - Luis Carlos Ealo')
                : (normalizedLang === 'es' ? 'CV - Luis Carlos Ealo' : 'Resume - Luis Carlos Ealo'),
            subject: 'Curriculum Vitae',
            author: 'Luis Carlos Ealo',
            creator: 'EaloLab CV Generator'
        });

        function drawPageChrome(pageNum) {
            doc.setFillColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
            doc.rect(0, 0, sidebarWidth, pageHeight, 'F');

            if (pageNum === 1) {
                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.triangle(0, 0, sidebarWidth, 0, 0, 72, 'F');
            }

            doc.setDrawColor(COLORS.sidebarLine[0], COLORS.sidebarLine[1], COLORS.sidebarLine[2]);
            doc.setLineWidth(0.3);
            doc.line(sidebarLineX, pageNum === 1 ? 66 : 14, sidebarLineX, pageHeight - 12);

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

            doc.setDrawColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
            doc.setLineWidth(0.32);
            doc.line(mainLineX, 0, mainLineX, pageHeight);

            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.triangle(pageWidth, pageHeight, pageWidth - 22, pageHeight, pageWidth, pageHeight - 22, 'F');
        }

        var currentPage = 1;
        drawPageChrome(1);

        // Page 1 Header Banner
        var bannerTop = 18;
        var bannerH = 29;
        doc.setFillColor(COLORS.bannerBg[0], COLORS.bannerBg[1], COLORS.bannerBg[2]);
        doc.rect(sidebarWidth, bannerTop, pageWidth - sidebarWidth, bannerH, 'F');

        doc.setDrawColor(COLORS.charcoal[0], COLORS.charcoal[1], COLORS.charcoal[2]);
        doc.setLineWidth(0.32);
        doc.line(mainLineX, bannerTop, mainLineX, bannerTop + bannerH);
        doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
        doc.roundedRect(mainLineX - 1.1, bannerTop + 4.5, 2.2, 20, 1.1, 1.1, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20.5);
        doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
        var firstPart = 'LUIS CARLOS ';
        doc.text(firstPart, mainTextX, bannerTop + 12.5);
        var firstPartW = doc.getTextWidth(firstPart);
        doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
        doc.text('EALO', mainTextX + firstPartW, bannerTop + 12.5);

        var subtitle = mode === 'academic'
            ? (normalizedLang === 'es'
                ? 'PROFESOR UNIVERSITARIO  •  INVESTIGADOR  •  MAGÍSTER EN CREACIÓN AUDIOVISUAL  •  ARTISTA TÉCNICO SENIOR  •  INGENIERO DE SISTEMAS'
                : 'UNIVERSITY PROFESSOR  •  RESEARCHER  •  M.A. IN AUDIOVISUAL CREATION  •  SENIOR TECHNICAL ARTIST  •  COMPUTER ENGINEER')
            : (normalizedLang === 'es'
                ? 'DESARROLLADOR DE VIDEOJUEGOS  •  ESPECIALISTA VR/AR  •  ARTISTA TÉCNICO SENIOR  •  ANIMADOR 3D  •  INGENIERO DE SISTEMAS'
                : 'GAME DEVELOPER  •  VR/AR SPECIALIST  •  TECHNICAL ARTIST  •  3D ANIMATOR  •  COMPUTER ENGINEER');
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
            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.roundedRect(mainLineX - 1.05, y - 4.4, 2.1, 7.2, 1.05, 1.05, 'F');

            doc.circle(mainTextX + 3.2, y - 0.8, 3.1, 'F');
            drawVectorIcon(doc, iconKind, mainTextX + 3.2, y - 0.8, COLORS.headingDark);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.8);
            doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
            doc.text(title.toUpperCase(), mainTextX + 8.5, y + 0.3);
            y += 7.2;
        }

        // 1. Profile
        var profileSource = (mode === 'academic' && data.profile_academic) ? data.profile_academic : data.profile;
        var profileText = profileSource ? (profileSource[normalizedLang] || profileSource.en || profileSource.es || '') : '';
        if (profileText) {
            drawMainSectionHeader(labels.profile, 'profile');
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.7);
            doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
            var profileLines = doc.splitTextToSize(profileText.trim(), mainContentWidth);
            profileLines.forEach(function (line) {
                ensureMainSpace(4.5);
                doc.text(line, mainTextX, y);
                y += 4.05;
            });
            y += 5;
        }

        function drawExperienceSection() {
            if (!Array.isArray(data.experience) || !data.experience.length) return;
            drawMainSectionHeader(labels.experience, 'briefcase');
            data.experience.forEach(function (exp, idx) {
                var role = pick(exp, 'role', normalizedLang);
                var company = pick(exp, 'company', normalizedLang);
                var period = pick(exp, 'period', normalizedLang);
                var bullets = Array.isArray(exp.bullets) ? exp.bullets : [];

                ensureMainSpace(Math.min(14 + bullets.length * 4.5, 24));

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(mainLineX, y - 1.1, 1.15, 'F');

                var dateWidth = 0;
                if (period) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.2);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    dateWidth = doc.getTextWidth(period) + 4;
                    doc.text(period, pageWidth - mainRightMargin, y, { align: 'right' });
                }

                if (role) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(9.1);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    var titleLines = doc.splitTextToSize(role.toUpperCase(), mainContentWidth - dateWidth);
                    titleLines.forEach(function (tLine) {
                        doc.text(tLine, mainTextX, y);
                        y += 3.9;
                    });
                }

                if (company) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(8.5);
                    doc.setTextColor(COLORS.mutedDark[0], COLORS.mutedDark[1], COLORS.mutedDark[2]);
                    doc.text(company, mainTextX, y);
                    y += 3.8;
                }

                y += 0.5;

                bullets.forEach(function (b) {
                    var bText = typeof b === 'string' ? b : (b[normalizedLang] || b.en || b.es || '');
                    if (!bText) return;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.4);
                    var bLines = doc.splitTextToSize(bText.trim(), mainContentWidth - 4.2);
                    ensureMainSpace(bLines.length * 3.8 + 1);
                    doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                    doc.text('•', mainTextX + 0.5, y);
                    doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
                    bLines.forEach(function (bLine) {
                        doc.text(bLine, mainTextX + 4.0, y);
                        y += 3.8;
                    });
                });

                if (idx < data.experience.length - 1) y += 3.2;
            });
            y += 4;
        }

        function drawTeachingSection() {
            if (!Array.isArray(data.teaching) || !data.teaching.length) return;
            drawMainSectionHeader(labels.teaching, 'education');
            data.teaching.forEach(function (item, idx) {
                var role = pick(item, 'role', normalizedLang);
                var inst = pick(item, 'institution', normalizedLang);
                var period = pick(item, 'period', normalizedLang);
                var desc = pick(item, 'description', normalizedLang);

                ensureMainSpace(20);

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(mainLineX, y - 1.1, 1.15, 'F');

                var dateWidth = 0;
                if (period) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.2);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    dateWidth = doc.getTextWidth(period) + 4;
                    doc.text(period, pageWidth - mainRightMargin, y, { align: 'right' });
                }

                if (role) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(9.1);
                    doc.setTextColor(COLORS.headingDark[0], COLORS.headingDark[1], COLORS.headingDark[2]);
                    var titleLines = doc.splitTextToSize(role.toUpperCase(), mainContentWidth - dateWidth);
                    titleLines.forEach(function (tLine) {
                        doc.text(tLine, mainTextX, y);
                        y += 3.9;
                    });
                }

                if (inst) {
                    doc.setFont('helvetica', 'italic');
                    doc.setFontSize(8.5);
                    doc.setTextColor(COLORS.mutedDark[0], COLORS.mutedDark[1], COLORS.mutedDark[2]);
                    doc.text(inst, mainTextX, y);
                    y += 3.8;
                }

                if (desc) {
                    y += 0.5;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.4);
                    doc.setTextColor(COLORS.bodyDark[0], COLORS.bodyDark[1], COLORS.bodyDark[2]);
                    var dLines = doc.splitTextToSize(desc, mainContentWidth);
                    ensureMainSpace(dLines.length * 3.8 + 1);
                    dLines.forEach(function (dLine) {
                        doc.text(dLine, mainTextX, y);
                        y += 3.8;
                    });
                }

                if (idx < data.teaching.length - 1) y += 3.2;
            });
            y += 4;
        }

        // 2 & 3. Main Experience Order based on CV focus
        if (mode === 'academic') {
            drawTeachingSection();
            drawExperienceSection();
        } else {
            drawExperienceSection();
            drawTeachingSection();
        }

        // Left Dark Sidebar
        var totalPages = doc.getNumberOfPages();
        var sy = 69;

        function drawSidebarSectionHeader(title, iconKind) {
            doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
            doc.roundedRect(sidebarLineX - 1.0, sy - 4.0, 2.0, 6.8, 1.0, 1.0, 'F');

            doc.setFillColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
            doc.circle(sidebarTextX + 2.5, sy - 0.6, 2.9, 'F');
            drawVectorIcon(doc, iconKind, sidebarTextX + 2.5, sy - 0.6, COLORS.charcoal);

            doc.setFont('helvetica', 'bold');
            var headerFontSize = 10;
            doc.setFontSize(headerFontSize);
            var upperTitle = title.toUpperCase();
            var maxHeaderW = sidebarWidth - (sidebarTextX + 7.5) - 3.5;
            while (headerFontSize > 8 && doc.getTextWidth(upperTitle) > maxHeaderW) {
                headerFontSize -= 0.4;
                doc.setFontSize(headerFontSize);
            }
            doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
            doc.text(upperTitle, sidebarTextX + 7.5, sy + 0.4);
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
            drawSidebarSectionHeader(labels.contact, 'user');
            var contactItems = mode === 'academic'
                ? [
                    { icon: 'globe', label: 'ealo.pro/edu', url: 'https://ealo.pro/edu' },
                    { icon: 'book', label: 'ealo.pro/academic', url: 'https://ealo.pro/academic' },
                    { icon: 'mail', label: 'contact@ealo.pro', url: 'mailto:contact@ealo.pro' },
                    { icon: 'link', label: 'linkedin.com/in/luiscarlosealo', url: 'https://www.linkedin.com/in/luiscarlosealo/' }
                ]
                : [
                    { icon: 'globe', label: 'ealo.pro', url: 'https://ealo.pro' },
                    { icon: 'portfolio', label: 'ealo.pro/portfolio', url: 'https://ealo.pro/portfolio' },
                    { icon: 'mail', label: 'contact@ealo.pro', url: 'mailto:contact@ealo.pro' },
                    { icon: 'link', label: 'linkedin.com/in/luiscarlosealo', url: 'https://www.linkedin.com/in/luiscarlosealo/' }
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

        function drawEducationSection(items) {
            drawSidebarSectionHeader(labels.education, 'education');
            items.forEach(function (edu, idx) {
                var degree = pick(edu, 'degree', normalizedLang);
                var inst = edu.institution || '';
                var details = pick(edu, 'details', normalizedLang);

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 1.0, 1.0, 'F');

                if (degree) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.3);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    var tLines = doc.splitTextToSize(degree.toUpperCase(), sidebarTextWidth);
                    tLines.forEach(function (tLine) {
                        doc.text(tLine, sidebarTextX, sy);
                        sy += 3.7;
                    });
                }

                if (inst) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8.1);
                    doc.setTextColor(COLORS.sidebarText[0], COLORS.sidebarText[1], COLORS.sidebarText[2]);
                    var oLines = doc.splitTextToSize(inst, sidebarTextWidth);
                    oLines.forEach(function (oLine) {
                        doc.text(oLine, sidebarTextX, sy);
                        sy += 3.55;
                    });
                }

                if (details) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.6);
                    doc.setTextColor(COLORS.sidebarMuted[0], COLORS.sidebarMuted[1], COLORS.sidebarMuted[2]);
                    var dLines = doc.splitTextToSize(details, sidebarTextWidth);
                    dLines.forEach(function (dLine) {
                        doc.text(dLine, sidebarTextX, sy);
                        sy += 3.4;
                    });
                }

                if (idx < items.length - 1) sy += 3.2;
            });
        }

        function measureSkillsHeight(skills) {
            var h = 10;
            doc.setFontSize(7.8);
            skills.forEach(function (skill) {
                var cat = pick(skill, 'category', normalizedLang);
                var items = pick(skill, 'items', normalizedLang);
                if (cat) h += 3.6;
                if (items) h += doc.splitTextToSize(items, sidebarTextWidth).length * 3.45;
                h += 2.6;
            });
            return h;
        }

        function drawSkillsSection(skills) {
            drawSidebarSectionHeader(labels.skills, 'skills');
            skills.forEach(function (skill, idx) {
                var cat = pick(skill, 'category', normalizedLang);
                var items = pick(skill, 'items', normalizedLang);

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 0.9, 1.0, 'F');

                if (cat) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.1);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    doc.text(cat.toUpperCase(), sidebarTextX, sy);
                    sy += 3.6;
                }

                if (items) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.8);
                    doc.setTextColor(COLORS.sidebarText[0], COLORS.sidebarText[1], COLORS.sidebarText[2]);
                    var sLines = doc.splitTextToSize(items, sidebarTextWidth);
                    sLines.forEach(function (sLine) {
                        doc.text(sLine, sidebarTextX, sy);
                        sy += 3.45;
                    });
                }

                if (idx < skills.length - 1) sy += 2.6;
            });
        }

        function toWatchUrl(rawUrl) {
            var u = String(rawUrl || '').trim();
            var m = u.match(/(?:youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{6,})/);
            return m ? ('https://www.youtube.com/watch?v=' + m[1]) : u;
        }

        function measurePublicationsHeight(acData) {
            if (!acData || !Array.isArray(acData.sections) || !acData.sections.length) return 0;
            var items = Array.isArray(acData.sections[0].items) ? acData.sections[0].items : [];
            if (!items.length) return 0;
            var h = 10;
            doc.setFontSize(8.0);
            items.forEach(function (item) {
                var title = pick(item, 'title', normalizedLang);
                var links = Array.isArray(item.links) ? item.links : [];
                if (title) h += doc.splitTextToSize(title.toUpperCase(), sidebarTextWidth).length * 3.5;
                if (item.stacked_buttons && links.length) {
                    h += links.length * 3.6;
                } else if (links.length && links[0].url) {
                    h += 3.6;
                }
                h += 2.6;
            });
            return h;
        }

        function drawPublicationsSection(acData) {
            if (!acData || !Array.isArray(acData.sections) || !acData.sections.length) return false;
            var pubSec = acData.sections[0];
            var items = Array.isArray(pubSec.items) ? pubSec.items : [];
            if (!items.length) return false;

            drawSidebarSectionHeader(labels.publications, 'book');

            items.forEach(function (item, idx) {
                if (sy > pageHeight - 20) return;
                var title = pick(item, 'title', normalizedLang);
                var links = Array.isArray(item.links) ? item.links : [];

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 0.9, 1.0, 'F');

                if (title) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.0);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    var tLines = doc.splitTextToSize(title.toUpperCase(), sidebarTextWidth);
                    tLines.forEach(function (tLine) {
                        doc.text(tLine, sidebarTextX, sy);
                        sy += 3.5;
                    });
                }

                if (item.stacked_buttons && links.length) {
                    links.forEach(function (lnk) {
                        if (!lnk || !lnk.url) return;
                        var lbl = pick(lnk, 'label', normalizedLang) || lnk.url;
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(7.6);
                        doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                        doc.textWithLink('• ' + lbl, sidebarTextX, sy, { url: lnk.url });
                        sy += 3.6;
                    });
                } else if (links.length && links[0].url) {
                    var linkLabel = pick(links[0], 'label', normalizedLang) || links[0].url;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.5);
                    doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                    doc.textWithLink(linkLabel, sidebarTextX, sy, { url: links[0].url });
                    sy += 3.6;
                }

                if (idx < items.length - 1) sy += 2.6;
            });
            return true;
        }

        function drawFeaturedProjectsSection(pfData) {
            if (!pfData || !Array.isArray(pfData.sections)) return false;
            var projects = [];
            pfData.sections.forEach(function (sec) {
                (sec.items || []).forEach(function (item) {
                    var links = Array.isArray(item.links) ? item.links : [];
                    var isArtstation = links.some(function (l) {
                        return l && l.url && l.url.toLowerCase().indexOf('artstation.com') !== -1;
                    });
                    if (isArtstation) return;
                    projects.push(item);
                });
            });
            if (!projects.length) return false;

            drawSidebarSectionHeader(labels.projects, 'portfolio');

            projects.forEach(function (item, idx) {
                if (sy > pageHeight - 16) return;
                var title = pick(item, 'title', normalizedLang);
                var links = Array.isArray(item.links) ? item.links : [];
                var embeds = Array.isArray(item.embeds) ? item.embeds : [];

                doc.setFillColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                doc.circle(sidebarLineX, sy - 0.9, 1.0, 'F');

                if (title) {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8.0);
                    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2]);
                    var tLines = doc.splitTextToSize(title.toUpperCase(), sidebarTextWidth);
                    tLines.forEach(function (tLine) {
                        doc.text(tLine, sidebarTextX, sy);
                        sy += 3.5;
                    });
                }

                var actionLabel = '';
                var actionUrl = '';
                if (links.length && links[0].url) {
                    actionLabel = pick(links[0], 'label', normalizedLang);
                    actionUrl = links[0].url;
                } else if (embeds.length) {
                    var rawEmb = typeof embeds[0] === 'string' ? embeds[0] : (embeds[0] && embeds[0].url);
                    if (rawEmb) {
                        actionLabel = labels.watchVideo;
                        actionUrl = toWatchUrl(rawEmb);
                    }
                }

                if (actionUrl) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.5);
                    doc.setTextColor(COLORS.yellow[0], COLORS.yellow[1], COLORS.yellow[2]);
                    doc.textWithLink(actionLabel, sidebarTextX, sy, { url: actionUrl });
                    sy += 3.6;
                }

                if (idx < projects.length - 1) sy += 2.6;
            });
            return true;
        }

        doc.setPage(1);
        sy = 69;
        drawContactSection();

        if (Array.isArray(data.education) && data.education.length) {
            drawSidebarDivider();
            drawEducationSection(data.education);
        }

        if (mode === 'academic') {
            var pubsOnPage2 = false;
            if (academicData) {
                var pubsNeeded = measurePublicationsHeight(academicData) + 8;
                if (pubsNeeded > 8 && sy + pubsNeeded <= pageHeight - 12) {
                    drawSidebarDivider();
                    drawPublicationsSection(academicData);
                } else if (pubsNeeded > 8) {
                    pubsOnPage2 = true;
                }
            }

            if (totalPages >= 2 || pubsOnPage2 || (Array.isArray(data.skills) && data.skills.length)) {
                if (totalPages < 2) {
                    doc.addPage();
                    totalPages = doc.getNumberOfPages();
                    drawPageChrome(totalPages);
                }
                doc.setPage(2);
                sy = 20;
                var hasAcademicPage2Block = false;
                if (pubsOnPage2 && academicData) {
                    if (drawPublicationsSection(academicData)) hasAcademicPage2Block = true;
                }
                if (Array.isArray(data.skills) && data.skills.length) {
                    if (hasAcademicPage2Block) drawSidebarDivider();
                    drawSkillsSection(data.skills);
                    hasAcademicPage2Block = true;
                }
                if (portfolioData && sy < pageHeight - 28) {
                    if (hasAcademicPage2Block) drawSidebarDivider();
                    drawFeaturedProjectsSection(portfolioData);
                }
            }
        } else {
            var skillsOnPage2 = false;
            if (Array.isArray(data.skills) && data.skills.length) {
                var skillsNeeded = measureSkillsHeight(data.skills) + 8;
                if (sy + skillsNeeded <= pageHeight - 12) {
                    drawSidebarDivider();
                    drawSkillsSection(data.skills);
                } else {
                    skillsOnPage2 = true;
                }
            }

            if (totalPages >= 2 || skillsOnPage2) {
                if (totalPages < 2) {
                    doc.addPage();
                    totalPages = doc.getNumberOfPages();
                    drawPageChrome(totalPages);
                }
                doc.setPage(2);
                sy = 20;
                var hasPage2Block = false;
                if (skillsOnPage2) {
                    drawSkillsSection(data.skills);
                    hasPage2Block = true;
                }
                if (academicData) {
                    if (hasPage2Block) drawSidebarDivider();
                    if (drawPublicationsSection(academicData)) hasPage2Block = true;
                }
                if (portfolioData && sy < pageHeight - 28) {
                    if (hasPage2Block) drawSidebarDivider();
                    drawFeaturedProjectsSection(portfolioData);
                }
            }
        }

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

        var filename = mode === 'academic'
            ? (normalizedLang === 'es' ? 'CV_Luis_Carlos_Ealo_Academico_ES.pdf' : 'CV_Luis_Carlos_Ealo_Academic_EN.pdf')
            : (normalizedLang === 'es' ? 'CV_Luis_Carlos_Ealo_Tech_ES.pdf' : 'CV_Luis_Carlos_Ealo_Tech_EN.pdf');

        return { doc: doc, filename: filename };
    }

    async function downloadGeneratedCV(mode) {
        var resolvedMode = mode === 'academic' || mode === 'tech'
            ? mode
            : (typeof global.getCurrentHomeMode === 'function' ? global.getCurrentHomeMode() : 'tech');
        if (typeof global.closeAllCvMenus === 'function') {
            global.closeAllCvMenus();
        }
        var buttons = Array.prototype.slice.call(document.querySelectorAll('.download-cv-btn'));
        var lang = typeof global.getCurrentLanguage === 'function'
            ? global.getCurrentLanguage()
            : (document.documentElement.lang === 'es' ? 'es' : 'en');
        var states = buttons.map(function (btn) {
            var icon = btn.querySelector('.download-cv-icon');
            var labelEl = btn.querySelector('[data-i18n="downloadCv"]');
            return {
                btn: btn,
                icon: icon,
                labelEl: labelEl,
                originalLabel: labelEl ? labelEl.textContent : '',
                originalIconClass: icon ? icon.className : ''
            };
        });

        try {
            states.forEach(function (st) {
                st.btn.disabled = true;
                if (st.icon) st.icon.className = 'download-cv-icon fa-solid fa-spinner fa-spin text-brand';
                if (st.labelEl) st.labelEl.textContent = lang === 'es' ? 'Generando PDF...' : 'Generating PDF...';
            });

            var results = await Promise.all([
                fetch('content/home.yml', { cache: 'no-store' }),
                fetch('content/academic.yml', { cache: 'no-store' }).catch(function () { return null; }),
                fetch('content/portfolio.yml', { cache: 'no-store' }).catch(function () { return null; }),
                loadProfileImageDataUrl('media/profile.jpg')
            ]);

            var homeResp = results[0];
            var academicResp = results[1];
            var portfolioResp = results[2];
            var profileImage = results[3];
            if (!homeResp.ok) throw new Error('Could not load content/home.yml');

            var yamlLoader = getJsYaml();
            var homeData = yamlLoader.load(await homeResp.text()) || {};
            var academicData = (academicResp && academicResp.ok)
                ? (yamlLoader.load(await academicResp.text()) || null)
                : null;
            var portfolioData = (portfolioResp && portfolioResp.ok)
                ? (yamlLoader.load(await portfolioResp.text()) || null)
                : null;

            var pdfResult = generateCVPdf(lang, homeData, {
                mode: resolvedMode,
                profileImage: profileImage,
                academicData: academicData,
                portfolioData: portfolioData
            });
            pdfResult.doc.save(pdfResult.filename);
        } catch (err) {
            console.error('Error generating CV PDF:', err);
        } finally {
            states.forEach(function (st) {
                st.btn.disabled = false;
                if (st.icon) st.icon.className = st.originalIconClass;
                if (st.labelEl) st.labelEl.textContent = st.originalLabel;
            });
        }
    }

    global.generateCVPdf = generateCVPdf;
    global.downloadGeneratedCV = downloadGeneratedCV;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            generateCVPdf: generateCVPdf
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);
