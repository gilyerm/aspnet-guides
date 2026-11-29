/* =====================================================================
   עורכי SQL ו-LINQ חיים.
   כל תלמיד מקבל מסד נתונים משלו (SQLite דרך sql.js) שרץ בדפדפן שלו ונשמר בו.
   שום דבר לא נשלח לשרת, וכפתור "איפוס המסד" מחזיר את נתוני ההתחלה.

   בעמוד:
     <div class="db-panel"></div>                           הטבלאות במסד + איפוס
     <div class="sql-lab" data-title="משימה">SELECT ...</div>  עורך SQL
     <div class="linq-lab" data-title="משימה">db.Products...</div>  עורך LINQ
   ===================================================================== */
(function () {
    'use strict';

    var BASE = (document.currentScript && document.currentScript.src || '').replace(/assets\/datalab\.js.*$/, '');
    var STORE_KEY = 'aspnet-guides-db';

    // ---------- נתוני ההתחלה ----------
    var SEED = [
        'PRAGMA foreign_keys = ON;',
        'CREATE TABLE Categories (Id INTEGER PRIMARY KEY, Name TEXT NOT NULL);',
        'CREATE TABLE Products (Id INTEGER PRIMARY KEY, Name TEXT NOT NULL, Price REAL NOT NULL, Description TEXT NULL, ' +
        'CategoryId INTEGER NULL REFERENCES Categories(Id));',
        "INSERT INTO Categories (Id, Name) VALUES (1, 'ציוד כתיבה'), (2, 'תיקים'), (3, 'מחשבים ואביזרים'), (4, 'ספרים');",
        'INSERT INTO Products (Id, Name, Price, Description, CategoryId) VALUES ' +
        "(1, 'עט כחול', 5, 'עט כדורי, כתיבה חלקה', 1)," +
        "(2, 'מחברת', 12, '80 דפים, שורות', 1)," +
        "(3, 'תיק גב', 89, 'עמיד למים, עם תא למחשב נייד', 2)," +
        "(4, 'קלמר', 25, NULL, 2)," +
        "(5, 'מחשבון מדעי', 60, 'מתאים לבגרות', 3)," +
        "(6, 'עכבר אלחוטי', 75, NULL, 3)," +
        "(7, 'אוזניות', 120, 'עם מיקרופון', 3)," +
        "(8, 'סרגל', 4, '30 ס\"מ', 1)," +
        "(9, 'מילון אנגלי-עברי', 95, NULL, 4)," +
        "(10, 'טוש מחיק', 8, 'צבע שחור', 1)," +
        "(11, 'מדבקות', 6, NULL, NULL);"
    ].join('\n');

    var SCHEMA = {
        Products: {
            entity: 'Product',
            cols: { Id: 'int', Name: 'string', Price: 'decimal', Description: 'string?', CategoryId: 'int?' },
            order: ['Id', 'Name', 'Price', 'Description', 'CategoryId'],
            navs: { Category: { set: 'Categories', fk: 'CategoryId', many: false } }
        },
        Categories: {
            entity: 'Category',
            cols: { Id: 'int', Name: 'string' },
            order: ['Id', 'Name'],
            navs: { Products: { set: 'Products', fk: 'CategoryId', many: true } }
        }
    };

    // ---------- כלים קטנים ----------
    function el(tag, attrs, html) {
        var e = document.createElement(tag);
        for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
        if (html != null) e.innerHTML = html;
        return e;
    }
    function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function fmt(v) {
        if (v === null || v === undefined) return '<span class="lab-null">NULL</span>';
        if (typeof v === 'boolean') return v ? 'true' : 'false';
        if (typeof v === 'number') return String(Math.round(v * 100) / 100);
        return esc(v);
    }

    // ---------- המסד ----------
    var SQL = null, db = null, loading = null, listeners = [];

    function loadScript(src) {
        return new Promise(function (ok, fail) {
            var s = document.createElement('script');
            s.src = src; s.onload = ok; s.onerror = fail;
            document.head.appendChild(s);
        });
    }
    function getDb() {
        if (db) return Promise.resolve(db);
        if (loading) return loading;
        loading = loadScript(BASE + 'assets/vendor/sqljs/sql-wasm.js').then(function () {
            return window.initSqlJs({ locateFile: function (f) { return BASE + 'assets/vendor/sqljs/' + f; } });
        }).then(function (S) {
            SQL = S;
            var saved = null;
            try { saved = localStorage.getItem(STORE_KEY); } catch (e) { }
            if (saved) {
                try {
                    var bin = atob(saved), arr = new Uint8Array(bin.length);
                    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                    db = new SQL.Database(arr);
                    db.exec('PRAGMA foreign_keys = ON;');
                } catch (e) { db = null; }
            }
            if (!db) { db = new SQL.Database(); db.exec(SEED); }
            return db;
        });
        return loading;
    }
    function saveDb() {
        try {
            var arr = db.export(), bin = '';
            for (var i = 0; i < arr.length; i += 0x8000) bin += String.fromCharCode.apply(null, arr.subarray(i, i + 0x8000));
            localStorage.setItem(STORE_KEY, btoa(bin));
        } catch (e) { }
        db.exec('PRAGMA foreign_keys = ON;');
        listeners.forEach(function (f) { f(); });
    }
    function resetDb() {
        db.close();
        db = new SQL.Database();
        db.exec(SEED);
        try { localStorage.removeItem(STORE_KEY); } catch (e) { }
        listeners.forEach(function (f) { f(); });
    }

    // SQL Server -> SQLite: כדי שהתלמידים יכתבו כמו בפרויקט האמיתי
    function toSqlite(sql) {
        var out = '', i = 0, inStr = false;
        // מחוץ למחרוזות: N'...' -> '...', dbo. -> (כלום)
        while (i < sql.length) {
            var ch = sql[i];
            if (inStr) {
                out += ch;
                if (ch === "'") { if (sql[i + 1] === "'") { out += "'"; i++; } else inStr = false; }
                i++; continue;
            }
            if (ch === "'") { inStr = true; out += ch; i++; continue; }
            if ((ch === 'N' || ch === 'n') && sql[i + 1] === "'" && !/[\w]/.test(sql[i - 1] || '')) { i++; continue; }
            if (/^dbo\./i.test(sql.substr(i, 4)) && !/[\w.\]]/.test(sql[i - 1] || '')) { i += 4; continue; }
            out += ch; i++;
        }
        // SELECT TOP n ... -> SELECT ... LIMIT n (בכל פקודה בנפרד)
        return out.split(/;(?=(?:[^']*'[^']*')*[^']*$)/).map(function (st) {
            var m = st.match(/^(\s*SELECT\s+(?:DISTINCT\s+)?)TOP\s*\(?\s*(\d+)\s*\)?\s+/i);
            if (!m) return st;
            return m[1] + st.slice(m[0].length).replace(/\s*$/, '') + ' LIMIT ' + m[2];
        }).join(';');
    }

    function friendlyError(msg) {
        var m;
        var tables = 'Products, Categories';
        if ((m = msg.match(/no such table: (\S+)/))) return 'אין במסד טבלה בשם <b>' + esc(m[1]) + '</b>. הטבלאות במסד: ' + tables + '. בדקו את האיות (ולפעמים חסרה s בסוף).';
        if ((m = msg.match(/no such column: (\S+)/))) return 'אין עמודה בשם <b>' + esc(m[1]) + '</b>. בדקו את האיות בטבלה שלמעלה. ואם התכוונתם לטקסט, הוא צריך להיות בתוך גרשיים: \'טקסט\'.';
        if ((m = msg.match(/near "([^"]*)": syntax error/))) return 'שגיאת כתיבה ליד <b>' + esc(m[1]) + '</b>. בדקו פסיקים, גרשיים וסדר המילים (SELECT ... FROM ... WHERE ... ORDER BY).';
        if (/unrecognized token: "'/.test(msg)) return 'חסר גרש סוגר \' בסוף הטקסט. כל טקסט צריך להיות בין שני גרשים: \'עט\'.';
        if (/incomplete input/.test(msg)) return 'הפקודה לא הסתיימה: אולי חסר גרש סוגר \' או סוגריים.';
        if ((m = msg.match(/NOT NULL constraint failed: \w+\.(\w+)/))) return 'חובה לתת ערך לעמודה <b>' + esc(m[1]) + '</b> (היא לא יכולה להיות ריקה).';
        if (/FOREIGN KEY constraint failed/.test(msg)) return 'המסד שמר על הקשר בין הטבלאות: או שאין קטגוריה עם המספר הזה, או שמנסים למחוק קטגוריה שעדיין יש בה מוצרים.';
        if ((m = msg.match(/UNIQUE constraint failed: \w+\.(\w+)/))) return 'כבר יש שורה עם ה-' + esc(m[1]) + ' הזה. בדרך כלל לא כותבים Id בעצמנו: המסד נותן אותו לבד.';
        if (/datatype mismatch/.test(msg)) return 'סוג ערך לא מתאים לעמודה (למשל טקסט בעמודה של מספר).';
        return esc(msg);
    }

    // ---------- טבלת תוצאות ----------
    function resultTable(columns, rows) {
        if (!rows.length) return '<p class="lab-msg">לא נמצאו שורות (0 תוצאות).</p>';
        return '<div class="lab-table-wrap"><table class="lab-table"><thead><tr>' +
            columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + fmt(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
            '</tbody></table></div><p class="lab-count">' + (rows.length === 1 ? 'שורה אחת' : rows.length + ' שורות') + '</p>';
    }

    // ---------- עורך עם צבעים (אותו מנגנון של "נסו בעצמכם") ----------
    function makeEditor(code, lang, onRun) {
        var hlCode = el('code'), hl = el('pre', { 'class': 'pg-hl', 'aria-hidden': 'true' });
        hl.appendChild(hlCode);
        var ta = el('textarea', { 'class': 'pg-editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'עורך ' + (lang === 'sql' ? 'SQL' : 'LINQ') });
        ta.value = code;
        var box = el('div', { 'class': 'pg-code' });
        box.appendChild(hl); box.appendChild(ta);
        function paint() {
            var text = ta.value;
            if (text.slice(-1) === '\n') text += ' ';
            var P = window.Prism;
            if (P && P.highlight && P.languages && P.languages[lang]) hlCode.innerHTML = P.highlight(text, P.languages[lang], lang);
            else hlCode.textContent = text;
            hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft;
        }
        function fit() {
            var lines = ta.value.split('\n').length;
            ta.style.minHeight = Math.min(Math.max(lines * 21.9 + 30, 90), 360) + 'px';
        }
        ta.addEventListener('input', paint);
        ta.addEventListener('scroll', function () { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; });
        ta.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); }
            else if (e.key === 'Tab' && !e.shiftKey) {
                e.preventDefault();
                var a = ta.selectionStart;
                ta.value = ta.value.slice(0, a) + '    ' + ta.value.slice(ta.selectionEnd);
                ta.selectionStart = ta.selectionEnd = a + 4; paint();
            }
        });
        fit(); paint();
        if (window.siteWithPrism) window.siteWithPrism(paint);
        return { box: box, ta: ta, paint: paint, fit: fit };
    }

    function buildLab(node, lang) {
        var original = node.textContent.replace(/^\n+|\s+$/g, '');
        var title = node.getAttribute('data-title');
        node.textContent = '';
        node.className = 'lab ' + (lang === 'sql' ? 'sql-lab' : 'linq-lab');
        if (title) node.parentNode.insertBefore(el('p', { 'class': 'pg-task' }, '<span aria-hidden="true">✏️</span> ' +
            esc(title).replace(/`([^`]+)`/g, '<code class="inline">$1</code>')), node);  // `קוד` בכותרת = קוד
        var out = el('div', { 'class': 'lab-out', 'aria-live': 'polite' }, '<p class="lab-msg">לחצו <b>▶ הרצה</b> (או <span class="keyboard">Ctrl</span>+<span class="keyboard">Enter</span>) כדי לראות את התוצאה.</p>');
        var ed;
        var run = function () {
            out.innerHTML = '<p class="lab-msg">מריץ...</p>';
            getDb().then(function () {
                out.innerHTML = lang === 'sql' ? runSql(ed.ta.value) : runLinq(ed.ta.value);
                if (window.siteWithPrism) window.siteWithPrism(function () {
                    out.querySelectorAll('code.lab-gen').forEach(function (c) {
                        if (window.Prism.languages.sql) c.innerHTML = window.Prism.highlight(c.textContent, window.Prism.languages.sql, 'sql');
                    });
                });
            }).catch(function () {
                out.innerHTML = '<p class="lab-error">לא הצלחנו לטעון את מסד הנתונים. רעננו את העמוד ונסו שוב.</p>';
            });
        };
        ed = makeEditor(original, lang === 'sql' ? 'sql' : 'csharp', run);
        var bar = el('div', { 'class': 'pg-bar' },
            '<span class="pg-tabs"><button type="button" class="active" tabindex="-1"><span class="pg-file pg-file-' + (lang === 'sql' ? 'sql' : 'cs') + '" aria-hidden="true"></span>' +
            (lang === 'sql' ? 'query.sql' : 'LINQ (C#)') + '</button></span>' +
            '<span class="pg-actions"><button type="button" class="lab-run" data-act="run">▶ הרצה</button>' +
            '<button type="button" class="pg-reset" data-act="reset" title="החזרת הקוד המקורי">↺ איפוס הקוד</button></span>');
        bar.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-act]');
            if (!b) return;
            if (b.getAttribute('data-act') === 'run') run();
            else { ed.ta.value = original; ed.fit(); ed.paint(); ed.ta.focus(); }
        });
        node.appendChild(bar);
        node.appendChild(ed.box);
        node.appendChild(out);
    }

    // ---------- הרצת SQL ----------
    function runSql(text) {
        var sql = text.trim();
        if (!sql) return '<p class="lab-msg">העורך ריק. כתבו פקודה, למשל <code class="inline">SELECT * FROM Products</code>.</p>';
        var lite = toSqlite(sql);
        var before = totalChanges();
        var res;
        try { res = db.exec(lite); }
        catch (e) { return '<p class="lab-error">' + friendlyError(e.message) + '</p>'; }
        var changed = totalChanges() - before;
        var html = '';
        res.forEach(function (r) { html += resultTable(r.columns, r.values); });
        var modifies = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\b/i.test(sql);
        if (modifies) {
            saveDb();
            html += '<p class="lab-ok">✓ הפקודה בוצעה. ' + (changed === 1 ? 'שורה אחת השתנתה.' : changed + ' שורות השתנו.') + '</p>';
            if (/\b(UPDATE|DELETE)\b/i.test(sql) && !/\bWHERE\b/i.test(sql) && changed > 1)
                html += '<p class="lab-warn">⚠️ שימו לב: בפקודה אין <code class="inline">WHERE</code>, ולכן היא שינתה <b>את כל השורות בטבלה</b>. במסד אמיתי אין "בטל". כאן אפשר ללחוץ "איפוס המסד".</p>';
        } else if (!res.length) {
            html = '<p class="lab-msg">לא נמצאו שורות (0 תוצאות).</p>';
        }
        return html;
    }
    function totalChanges() {
        var r = db.exec('SELECT total_changes()');
        return r[0].values[0][0];
    }

    // =================================================================
    //  LINQ: קורא את החלק של LINQ שלומדים, מתרגם ל-SQL ומריץ על אותו מסד
    // =================================================================
    function LinqError(msg, pos) { this.msg = msg; this.pos = pos; }

    function tokenize(src) {
        var toks = [], i = 0, line = 1;
        var re2 = /^(=>|==|!=|>=|<=|&&|\|\||\?\?)/;
        while (i < src.length) {
            var ch = src[i];
            if (ch === '\n') { line++; i++; continue; }
            if (/\s/.test(ch)) { i++; continue; }
            if (src.substr(i, 2) === '//') { while (i < src.length && src[i] !== '\n') i++; continue; }
            if (/[0-9]/.test(ch)) {
                var m = src.slice(i).match(/^\d+(\.\d+)?[mMdDfF]?/);
                toks.push({ t: 'num', v: parseFloat(m[0]), line: line }); i += m[0].length; continue;
            }
            if (ch === '"') {
                var j = i + 1, s = '';
                while (j < src.length && src[j] !== '"') { if (src[j] === '\\') { j++; } if (src[j] === '\n') break; s += src[j]; j++; }
                if (src[j] !== '"') throw new LinqError('חסר מירכאות סוגרות " למחרוזת.', line);
                toks.push({ t: 'str', v: s, line: line }); i = j + 1; continue;
            }
            if (ch === "'") throw new LinqError('ב-C# כותבים טקסט בתוך מירכאות כפולות "טקסט", ולא בגרש בודד כמו ב-SQL.', line);
            if (/[A-Za-z_֐-׿]/.test(ch)) {
                var w = src.slice(i).match(/^[A-Za-z_֐-׿][\w֐-׿]*/)[0];
                toks.push({ t: 'id', v: w, line: line }); i += w.length; continue;
            }
            var two = src.slice(i).match(re2);
            if (two) { toks.push({ t: 'op', v: two[0], line: line }); i += 2; continue; }
            if ('.,(){}[];=<>!+-*/%?'.indexOf(ch) >= 0) { toks.push({ t: 'op', v: ch, line: line }); i++; continue; }
            throw new LinqError('התו ' + ch + ' לא מוכר כאן.', line);
        }
        toks.push({ t: 'eof', v: '', line: line });
        return toks;
    }

    function Parser(toks) { this.toks = toks; this.i = 0; }
    Parser.prototype = {
        peek: function (o) { return this.toks[this.i + (o || 0)]; },
        next: function () { return this.toks[this.i++]; },
        is: function (v, o) { var t = this.peek(o); return t.t !== 'str' && t.v === v; },
        expect: function (v, what) {
            var t = this.next();
            if (t.v !== v || t.t === 'str') throw new LinqError('חסר ' + (what || v) + (t.t === 'eof' ? ' בסוף.' : ' לפני "' + t.v + '".'), t.line);
            return t;
        },
        program: function () {
            var st = [];
            while (this.peek().t !== 'eof') {
                if (this.is(';')) { this.next(); continue; }
                st.push(this.statement());
                if (this.peek().t !== 'eof') this.expect(';', 'נקודה-פסיק ;');
            }
            return st;
        },
        statement: function () {
            var line = this.peek().line;
            if (this.is('var') || (['int', 'string', 'decimal', 'double', 'bool'].indexOf(this.peek().v) >= 0 && this.peek(1).t === 'id' && this.is('=', 2))) {
                this.next();
                var name = this.next();
                if (name.t !== 'id') throw new LinqError('אחרי var צריך לבוא שם של משתנה.', name.line);
                this.expect('=', '=');
                return { k: 'var', name: name.v, e: this.expr(), line: line };
            }
            var e = this.expr();
            if (this.is('=')) { this.next(); return { k: 'assign', target: e, e: this.expr(), line: line }; }
            return { k: 'expr', e: e, line: line };
        },
        expr: function () { return this.or(); },
        or: function () { var l = this.and(); while (this.is('||')) { this.next(); l = { k: 'bin', op: '||', l: l, r: this.and() }; } return l; },
        and: function () { var l = this.cmp(); while (this.is('&&')) { this.next(); l = { k: 'bin', op: '&&', l: l, r: this.cmp() }; } return l; },
        cmp: function () {
            var l = this.add();
            while (['==', '!=', '>', '<', '>=', '<='].indexOf(this.peek().v) >= 0 && this.peek().t === 'op') {
                var op = this.next().v; l = { k: 'bin', op: op, l: l, r: this.add() };
            }
            return l;
        },
        add: function () {
            var l = this.mul();
            while ((this.is('+') || this.is('-')) && this.peek().t === 'op') { var op = this.next().v; l = { k: 'bin', op: op, l: l, r: this.mul() }; }
            return l;
        },
        mul: function () {
            var l = this.unary();
            while ((this.is('*') || this.is('/') || this.is('%')) && this.peek().t === 'op') { var op = this.next().v; l = { k: 'bin', op: op, l: l, r: this.unary() }; }
            return l;
        },
        unary: function () {
            if (this.is('!') && this.peek().t === 'op') { this.next(); return { k: 'not', e: this.unary() }; }
            if (this.is('-') && this.peek().t === 'op') { this.next(); return { k: 'neg', e: this.unary() }; }
            return this.postfix();
        },
        postfix: function () {
            var e = this.primary();
            for (;;) {
                if (this.is('.')) {
                    this.next();
                    var name = this.next();
                    if (name.t !== 'id') throw new LinqError('אחרי נקודה צריך לבוא שם.', name.line);
                    if (this.is('(')) {
                        this.next();
                        var args = [];
                        if (!this.is(')')) { do { args.push(this.lambdaOrExpr()); } while (this.is(',') && this.next()); }
                        this.expect(')', 'סוגריים סוגרים )');
                        e = { k: 'call', target: e, name: name.v, args: args, line: name.line };
                    } else e = { k: 'member', target: e, name: name.v, line: name.line };
                } else break;
            }
            return e;
        },
        lambdaOrExpr: function () {
            if (this.peek().t === 'id' && this.is('=>', 1)) {
                var p = this.next().v; this.next();
                return { k: 'lambda', param: p, body: this.expr() };
            }
            return this.expr();
        },
        primary: function () {
            var t = this.next();
            if (t.t === 'num') return { k: 'lit', v: t.v };
            if (t.t === 'str') return { k: 'lit', v: t.v };
            if (t.t === 'id') {
                if (t.v === 'true') return { k: 'lit', v: true };
                if (t.v === 'false') return { k: 'lit', v: false };
                if (t.v === 'null') return { k: 'lit', v: null };
                if (t.v === 'new') return this.newObj(t);
                return { k: 'name', name: t.v, line: t.line };
            }
            if (t.v === '(') { var e = this.expr(); this.expect(')', 'סוגריים סוגרים )'); return e; }
            throw new LinqError(t.t === 'eof' ? 'הקוד נגמר באמצע.' : 'לא ציפינו ל-"' + t.v + '" כאן.', t.line);
        },
        newObj: function (t) {
            var type = null;
            if (this.peek().t === 'id') type = this.next().v;
            if (this.is('(')) { this.next(); this.expect(')', ')'); }
            this.expect('{', 'סוגריים מסולסלים {');
            var fields = [];
            while (!this.is('}')) {
                var e = this.expr();
                if (this.is('=') && e.k === 'name') { this.next(); fields.push({ name: e.name, e: this.expr() }); }
                else if (e.k === 'member') fields.push({ name: e.name, e: e });
                else throw new LinqError('בתוך { } כותבים שם = ערך, מופרדים בפסיקים.', t.line);
                if (this.is(',')) this.next(); else break;
            }
            this.expect('}', 'סוגריים מסולסלים סוגרים }');
            return { k: 'new', type: type, fields: fields, line: t.line };
        }
    };

    // ----- תרגום ביטוי בתוך למדה ל-SQL -----
    function sqlLit(v) {
        if (v === null) return 'NULL';
        if (typeof v === 'boolean') return v ? '1' : '0';
        if (typeof v === 'number') return String(v);
        return "N'" + String(v).replace(/'/g, "''") + "'";
    }
    function likeLit(v, pre, post) { return "N'" + pre + String(v).replace(/'/g, "''").replace(/%/g, '[%]') + post + "'"; }

    function checkProp(setName, prop, line) {
        var S = SCHEMA[setName];
        if (S.cols[prop] || S.navs[prop]) return;
        var all = Object.keys(S.cols).concat(Object.keys(S.navs));
        var near = all.filter(function (c) { return c.toLowerCase() === prop.toLowerCase(); })[0];
        if (near) throw new LinqError('אין ' + prop + ' ב-' + S.entity + ', אבל יש ' + near + '. ב-C# יש הבדל בין אותיות גדולות לקטנות.', line);
        throw new LinqError('ל-' + S.entity + ' אין שדה בשם ' + prop + '. השדות שלו: ' + all.join(', ') + '.', line);
    }

    // ctx: { param, set, alias (או null), join: {used:bool}, vars }
    function toSql(e, ctx) {
        switch (e.k) {
            case 'lit': return sqlLit(e.v);
            case 'name':
                if (e.name === ctx.param) throw new LinqError('צריך לכתוב שדה, למשל ' + ctx.param + '.Name, ולא רק ' + ctx.param + '.', e.line);
                if (e.name in ctx.vars) {
                    var v = ctx.vars[e.name];
                    if (v === null || typeof v !== 'object') return sqlLit(v);
                }
                throw new LinqError('המשתנה ' + e.name + ' לא מוכר.', e.line);
            case 'member': return memberSql(e, ctx);
            case 'not': return 'NOT (' + toSql(e.e, ctx) + ')';
            case 'neg': return '-' + toSql(e.e, ctx);
            case 'bin':
                var l = e.l, r = e.r;
                if ((e.op === '==' || e.op === '!=') && (isNull(l) || isNull(r))) {
                    var side = isNull(l) ? r : l;
                    return toSql(side, ctx) + (e.op === '==' ? ' IS NULL' : ' IS NOT NULL');
                }
                var map = { '&&': 'AND', '||': 'OR', '==': '=', '!=': '<>' };
                var ls = toSql(l, ctx), rs = toSql(r, ctx);
                if (e.op === '||' ) return '(' + ls + ' OR ' + rs + ')';
                if (e.op === '+' && (isStr(l) || isStr(r))) return ls + ' + ' + rs;
                return ls + ' ' + (map[e.op] || e.op) + ' ' + rs;
            case 'call':
                var m = e.name, a = e.args;
                if (['Contains', 'StartsWith', 'EndsWith'].indexOf(m) >= 0 && a.length === 1 && a[0].k === 'lit' && typeof a[0].v === 'string') {
                    var col = toSql(e.target, ctx);
                    return col + ' LIKE ' + likeLit(a[0].v, m === 'StartsWith' ? '' : '%', m === 'EndsWith' ? '' : '%');
                }
                if (m === 'ToUpper' || m === 'ToLower') return (m === 'ToUpper' ? 'UPPER(' : 'LOWER(') + toSql(e.target, ctx) + ')';
                throw new LinqError('הפעולה ' + m + ' לא נתמכת בעורך שבאתר (בתוך התנאי אפשר: Contains, StartsWith, EndsWith).', e.line);
            case 'lambda': throw new LinqError('למדה (x => ...) בתוך למדה לא נתמכת כאן.', 0);
            case 'new': throw new LinqError('new { } אפשר לכתוב רק בתוך Select.', e.line);
        }
        throw new LinqError('ביטוי לא נתמך.', e.line);
    }
    function isNull(e) { return e.k === 'lit' && e.v === null; }
    function isStr(e) { return e.k === 'lit' && typeof e.v === 'string'; }

    function memberSql(e, ctx) {
        // p.Prop  |  p.Nav.Prop  |  p.Prop.Length
        var chain = [], cur = e;
        while (cur.k === 'member') { chain.unshift(cur.name); cur = cur.target; }
        if (cur.k !== 'name' || cur.name !== ctx.param) {
            if (cur.k === 'name' && cur.name in ctx.vars && ctx.vars[cur.name] && typeof ctx.vars[cur.name] === 'object' && chain.length === 1) {
                var obj = ctx.vars[cur.name];
                if (obj.__entity && chain[0] in obj) return sqlLit(obj[chain[0]]);
            }
            throw new LinqError('בתוך התנאי כותבים ' + ctx.param + '.שדה (הפרמטר של הלמדה).', e.line);
        }
        var S = SCHEMA[ctx.set];
        checkProp(ctx.set, chain[0], e.line);
        if (S.navs[chain[0]]) {
            var nav = S.navs[chain[0]];
            if (nav.many) throw new LinqError(chain[0] + ' היא רשימה. כאן אפשר לכתוב למשל ' + ctx.param + '.' + chain[0] + '.Count()... אבל זה לא נתמך בעורך שבאתר.', e.line);
            if (chain.length < 2) throw new LinqError('צריך לבחור שדה של ' + chain[0] + ', למשל ' + ctx.param + '.' + chain[0] + '.Name.', e.line);
            checkProp(nav.set, chain[1], e.line);
            ctx.join.used = true;
            return 'c.' + chain[1];
        }
        if (chain[1] === 'Length') return 'LEN(' + col(ctx, chain[0]) + ')';
        if (chain.length > 1) throw new LinqError(chain.join('.') + ' לא נתמך כאן.', e.line);
        return col(ctx, chain[0]);
    }
    function col(ctx, name) { return ctx.join.used || ctx.alias ? 'p.' + name : name; }

    // ----- שאילתה -----
    function Query(set) {
        this.set = set; this.where = []; this.order = []; this.select = null; this.take = null; this.skip = null;
        this.include = false; this.agg = null; this.single = null;
    }

    function evalExpr(e, env) {
        switch (e.k) {
            case 'lit': return e.v;
            case 'name':
                if (e.name === 'db') return { __db: true };
                if (e.name in env.vars) return env.vars[e.name];
                if (/^[A-Z]/.test(e.name) && SCHEMA[e.name + 's']) throw new LinqError('כדי להגיע לטבלה כותבים db.' + e.name + 's (עם db. לפני).', e.line);
                throw new LinqError('המשתנה ' + e.name + ' לא מוכר. אולי שכחתם להגדיר אותו עם var?', e.line);
            case 'member':
                var t = evalExpr(e.target, env);
                if (t && t.__db) {
                    if (SCHEMA[e.name]) return new Query(e.name);
                    var near = Object.keys(SCHEMA).filter(function (k) { return k.toLowerCase() === e.name.toLowerCase(); })[0];
                    throw new LinqError('ב-db אין ' + e.name + '. ' + (near ? 'התכוונתם ל-' + near + '? (אותיות גדולות וקטנות חשובות)' : 'יש: db.Products, db.Categories.'), e.line);
                }
                if (t && t.__entity) {
                    var setName = t.__set;
                    if (!(e.name in SCHEMA[setName].cols)) checkProp(setName, e.name, e.line);
                    if (SCHEMA[setName].navs[e.name]) throw new LinqError('כדי להשתמש ב-' + e.name + ' צריך Include. בעורך שבאתר: ' + 'כתבו את זה בתוך Select.', e.line);
                    return t[e.name];
                }
                if (Array.isArray(t) && e.name === 'Count') return t.length;
                if (t === null || t === undefined) throw new LinqError('NullReferenceException: המשתנה ריק (null), ולכן אין לו ' + e.name + '. אולי FirstOrDefault או Find לא מצאו כלום?', e.line);
                throw new LinqError('אי אפשר לקרוא ' + e.name + ' כאן.', e.line);
            case 'call': return evalCall(e, env);
            case 'new': return evalNew(e, env);
            case 'bin':
                var a = evalExpr(e.l, env), b = evalExpr(e.r, env);
                switch (e.op) {
                    case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b;
                    case '==': return a === b; case '!=': return a !== b; case '>': return a > b; case '<': return a < b;
                    case '>=': return a >= b; case '<=': return a <= b; case '&&': return a && b; case '||': return a || b;
                }
                break;
            case 'not': return !evalExpr(e.e, env);
            case 'neg': return -evalExpr(e.e, env);
            case 'lambda': throw new LinqError('למדה (x => ...) כותבים רק בתוך פעולה כמו Where או OrderBy.', 0);
        }
        throw new LinqError('ביטוי לא נתמך.', e.line);
    }

    function evalNew(e, env) {
        var set = Object.keys(SCHEMA).filter(function (k) { return SCHEMA[k].entity === e.type; })[0];
        if (!set) throw new LinqError(e.type ? 'אין מחלקה בשם ' + e.type + '. יש: Product, Category.' : 'new { } בלי שם מחלקה אפשר רק בתוך Select.', e.line);
        var S = SCHEMA[set], obj = { __entity: true, __set: set, __state: 'detached' };
        S.order.forEach(function (c) { obj[c] = S.cols[c] === 'string' ? '' : (S.cols[c].slice(-1) === '?' ? null : 0); });
        obj.Id = 0;
        e.fields.forEach(function (f) {
            if (!(f.name in S.cols)) checkProp(set, f.name, e.line);
            if (S.navs[f.name]) throw new LinqError('בעורך שבאתר מקשרים לקטגוריה עם CategoryId = מספר.', e.line);
            if (f.name === 'Id') throw new LinqError('את Id לא כותבים בעצמנו: המסד נותן אותו לבד כשהשורה נשמרת.', e.line);
            obj[f.name] = evalExpr(f.e, env);
        });
        return obj;
    }

    function lambdaArg(a, name, line) {
        if (!a || a.k !== 'lambda') throw new LinqError(name + ' צריך למדה, למשל ' + name + '(p => p.Price > 50).', line);
        return a;
    }
    function condSql(q, lam, env) {
        var ctx = { param: lam.param, set: q.set, alias: null, join: q.joinRef, vars: env.vars };
        return toSql(lam.body, ctx);
    }

    function evalCall(e, env) {
        // db.SaveChanges()
        if (e.target.k === 'name' && e.target.name === 'db') {
            if (e.name === 'SaveChanges') return saveChanges(env);
            throw new LinqError('ל-db אין פעולה בשם ' + e.name + '. התכוונתם ל-db.SaveChanges()?', e.line);
        }
        var t = evalExpr(e.target, env);
        var name = e.name, args = e.args;
        if (t instanceof Query) return queryCall(t, e, env);
        if (Array.isArray(t)) {
            if (name === 'Count' && !args.length) return t.length;
            if (name === 'ToList') return t;
            throw new LinqError('על רשימה שכבר נטענה (אחרי ToList) הפעולה ' + name + ' לא נתמכת בעורך שבאתר. כתבו אותה לפני ToList.', e.line);
        }
        if (typeof t === 'string' && name === 'ToUpper') return t.toUpperCase();
        if (t === null || t === undefined) throw new LinqError('NullReferenceException: המשתנה ריק (null). אולי FirstOrDefault או Find לא מצאו כלום?', e.line);
        throw new LinqError('הפעולה ' + name + ' לא נתמכת כאן.', e.line);
    }

    function queryCall(q0, e, env) {
        var q = cloneQ(q0), name = e.name, a = e.args, line = e.line;
        if (q.agg || q.single) throw new LinqError('אחרי ' + (q.agg || q.single) + ' התוצאה כבר אינה רשימה.', line);
        switch (name) {
            case 'Where': q.where.push(lambdaArg(a[0], 'Where', line)); return q;
            case 'OrderBy': case 'OrderByDescending':
                q.order = [{ lam: lambdaArg(a[0], name, line), desc: name === 'OrderByDescending' }]; return q;
            case 'ThenBy': case 'ThenByDescending':
                if (!q.order.length) throw new LinqError(name + ' בא רק אחרי OrderBy.', line);
                q.order.push({ lam: lambdaArg(a[0], name, line), desc: name === 'ThenByDescending' }); return q;
            case 'Select': q.select = lambdaArg(a[0], 'Select', line); return q;
            case 'Include':
                var lam = lambdaArg(a[0], 'Include', line);
                if (!(lam.body.k === 'member' && SCHEMA[q.set].navs[lam.body.name])) throw new LinqError('Include מקבל קשר, למשל Include(p => p.Category).', line);
                if (SCHEMA[q.set].navs[lam.body.name].many) throw new LinqError('Include של רשימה (' + lam.body.name + ') לא נתמך בעורך שבאתר. נסו מהצד של המוצר: db.Products.Include(p => p.Category).', line);
                q.include = true; return q;
            case 'Take': q.take = num(a[0], env, 'Take', line); return q;
            case 'Skip': q.skip = num(a[0], env, 'Skip', line); return q;
            case 'ToList': return run(q, env);
            case 'Count': case 'Any':
                if (a[0]) q.where.push(lambdaArg(a[0], name, line));
                q.agg = name; return run(q, env);
            case 'Sum': case 'Average': case 'Max': case 'Min':
                q.select = lambdaArg(a[0], name, line); q.agg = name; return run(q, env);
            case 'First': case 'FirstOrDefault': case 'Single': case 'SingleOrDefault':
                if (a[0]) q.where.push(lambdaArg(a[0], name, line));
                q.single = name; q.take = name.indexOf('Single') === 0 ? 2 : 1; return run(q, env);
            case 'Find':
                if (q.where.length || q.select) throw new LinqError('Find כותבים ישר על הטבלה: db.' + q.set + '.Find(3).', line);
                var id = evalExpr(a[0], env);
                q.where.push({ k: 'lambda', param: 'x', body: { k: 'bin', op: '==', l: { k: 'member', target: { k: 'name', name: 'x' }, name: 'Id' }, r: { k: 'lit', v: id } } });
                q.single = 'Find'; q.take = 1; return run(q, env);
            case 'Add': case 'Remove': case 'Update':
                var ent = evalExpr(a[0], env);
                if (ent === null && name !== 'Add') throw new LinqError('המשתנה ריק (null): Find או FirstOrDefault לא מצאו את השורה. אולי כבר מחקתם אותה? אפשר ללחוץ ↺ איפוס המסד.', line);
                if (!ent || !ent.__entity) throw new LinqError(name === 'Add' ? 'Add מקבל אובייקט חדש, למשל: db.Products.Add(new Product { Name = "סרגל", Price = 4 })' : name + ' מקבל אובייקט שנטען מהמסד (למשל עם Find).', line);
                if (ent.__set !== q.set) throw new LinqError('האובייקט הוא ' + SCHEMA[ent.__set].entity + ', אבל הטבלה היא ' + q.set + '.', line);
                if (name === 'Add') { ent.__state = 'added'; env.tracked.push(ent); env.log.push({ note: 'Add: ' + SCHEMA[q.set].entity + ' סומן להוספה. הוא יישמר רק ב-SaveChanges.' }); }
                else if (name === 'Remove') { ent.__state = 'deleted'; if (env.tracked.indexOf(ent) < 0) env.tracked.push(ent); env.log.push({ note: 'Remove: השורה סומנה למחיקה. היא תימחק רק ב-SaveChanges.' }); }
                else { if (env.tracked.indexOf(ent) < 0) env.tracked.push(ent); }
                return undefined;
        }
        if (name === 'OrderByDesc' || name === 'Orderby' || name === 'where' || name === 'select') throw new LinqError('אין פעולה בשם ' + name + '. שימו לב לאיות ולאותיות גדולות (Where, Select, OrderBy, OrderByDescending).', line);
        throw new LinqError('הפעולה ' + name + ' לא נתמכת בעורך שבאתר. נתמכות: Where, OrderBy, OrderByDescending, ThenBy, Select, Include, Take, Skip, Count, Any, Sum, Average, Max, Min, First, FirstOrDefault, Find, ToList, Add, Remove, SaveChanges.', line);
    }
    function num(a, env, name, line) {
        var v = a ? evalExpr(a, env) : null;
        if (typeof v !== 'number') throw new LinqError(name + ' מקבל מספר, למשל ' + name + '(3).', line);
        return v;
    }
    function cloneQ(q) {
        var n = new Query(q.set);
        n.where = q.where.slice(); n.order = q.order.slice(); n.select = q.select; n.take = q.take; n.skip = q.skip; n.include = q.include;
        return n;
    }

    // בונה SQL (בכתיבה של SQL Server, כמו שהתלמידים רואים) ומריץ
    function run(q, env) {
        var join = { used: !!q.include };
        q.joinRef = join;
        var S = SCHEMA[q.set], P = q.set === 'Products';
        // מעבר ראשון: לגלות אם צריך JOIN
        var conds = q.where.map(function (w) { return condSql(q, w, env); });
        var orders = q.order.map(function (o) { return condSql(q, o.lam, env) + (o.desc ? ' DESC' : ''); });
        var selCols = null, selNames = null, scalar = false;
        if (q.select) {
            var lam = q.select, b = lam.body;
            var ctx = { param: lam.param, set: q.set, alias: null, join: join, vars: env.vars };
            if (b.k === 'new' && !b.type) {
                selCols = b.fields.map(function (f) { return toSql(f.e, ctx); });
                selNames = b.fields.map(function (f) { return f.name; });
            } else if (b.k === 'new') {
                throw new LinqError('בתוך Select כותבים new { ... } בלי שם מחלקה.', b.line);
            } else {
                selCols = [toSql(b, ctx)]; selNames = [b.k === 'member' ? b.name : 'ערך']; scalar = true;
            }
        }
        if (join.used && !P) throw new LinqError('קשר נתמך כאן רק מהצד של המוצר (p.Category).', 0);
        // מעבר שני, עכשיו כשידוע אם יש JOIN (הכינויים p. ו-c.)
        conds = q.where.map(function (w) { return condSql(q, w, env); });
        orders = q.order.map(function (o) { return condSql(q, o.lam, env) + (o.desc ? ' DESC' : ''); });
        if (q.select) {
            var lam2 = q.select, b2 = lam2.body, ctx2 = { param: lam2.param, set: q.set, alias: null, join: join, vars: env.vars };
            selCols = b2.k === 'new' ? b2.fields.map(function (f) { return toSql(f.e, ctx2); }) : [toSql(b2, ctx2)];
        }
        var from = join.used ? q.set + ' AS p LEFT JOIN Categories AS c ON p.CategoryId = c.Id' : q.set;
        var what;
        if (q.agg === 'Count') what = 'COUNT(*)';
        else if (q.agg === 'Any') what = null;
        else if (q.agg) what = { Sum: 'SUM', Average: 'AVG', Max: 'MAX', Min: 'MIN' }[q.agg] + '(' + selCols[0] + ')';
        else if (selCols) what = selCols.map(function (c, i) { var plain = c.replace(/^[pc]\./, ''); return plain === selNames[i] ? c : c + ' AS ' + selNames[i]; }).join(', ');
        else if (join.used && q.include) what = 'p.*, c.Name AS CategoryName';
        else what = join.used ? 'p.*' : '*';
        var where = conds.length ? '\nWHERE ' + conds.join(' AND ') : '';
        var orderBy = orders.length ? '\nORDER BY ' + orders.join(', ') : '';
        var shown, exec;
        if (q.agg === 'Any') {
            shown = 'SELECT CASE WHEN EXISTS (\n    SELECT 1 FROM ' + from + where.replace('\n', ' ') + '\n) THEN 1 ELSE 0 END';
            exec = shown;
        } else if (q.skip != null) {
            if (!orders.length) throw new LinqError('Skip צריך סדר: כתבו קודם OrderBy (גם במסד האמיתי).', 0);
            shown = 'SELECT ' + what + '\nFROM ' + from + where + orderBy + '\nOFFSET ' + q.skip + ' ROWS' + (q.take != null ? ' FETCH NEXT ' + q.take + ' ROWS ONLY' : '');
            exec = 'SELECT ' + what + ' FROM ' + from + where + orderBy + ' LIMIT ' + (q.take != null ? q.take : -1) + ' OFFSET ' + q.skip;
        } else {
            shown = 'SELECT ' + (q.take != null ? 'TOP ' + q.take + ' ' : '') + what + '\nFROM ' + from + where + orderBy;
            exec = shown;
        }
        var res;
        try { res = db.exec(toSqlite(exec.replace(/LEN\(/g, 'LENGTH(').replace(/\n/g, ' '))); }
        catch (err) { throw new LinqError('המסד החזיר שגיאה: ' + err.message, 0); }
        env.log.push({ sql: shown });
        var cols = res[0] ? res[0].columns : [], rows = res[0] ? res[0].values : [];
        if (q.agg === 'Count') return rows[0][0];
        if (q.agg === 'Any') return rows[0][0] === 1;
        if (q.agg) {
            var v = rows[0][0];
            if (v === null && q.agg !== 'Sum') throw new LinqError('InvalidOperationException: אין שורות, ולכן אין ' + q.agg + '. (Sum של רשימה ריקה מחזיר 0.)', 0);
            return v === null ? 0 : v;
        }
        var list = rows.map(function (r) {
            if (scalar) return r[0];
            var o = {};
            cols.forEach(function (c, i) { o[c] = r[i]; });
            if (!q.select) {
                o.__entity = true; o.__set = q.set; o.__state = 'unchanged'; o.__orig = {};
                S.order.forEach(function (c) { o.__orig[c] = o[c]; });
                env.tracked.push(o);
            } else o.__anon = selNames;
            return o;
        });
        if (q.single) {
            if (q.single.indexOf('Single') === 0 && list.length > 1) throw new LinqError('InvalidOperationException: Single מצא יותר משורה אחת. אם זה בסדר, השתמשו ב-First.', 0);
            if (!list.length) {
                if (q.single === 'First' || q.single === 'Single') throw new LinqError('InvalidOperationException: ' + q.single + ' לא מצא אף שורה (Sequence contains no elements). אם ייתכן שאין תוצאה, השתמשו ב-' + q.single + 'OrDefault, ובדקו אם התוצאה null.', 0);
                return null;
            }
            return list[0];
        }
        return list;
    }

    function saveChanges(env) {
        var count = 0;
        env.tracked.forEach(function (o) {
            var S = SCHEMA[o.__set], sql = null, lite = null;
            if (o.__state === 'added') {
                var cs = S.order.filter(function (c) { return c !== 'Id'; });
                sql = 'INSERT INTO ' + o.__set + ' (' + cs.join(', ') + ')\nVALUES (' + cs.map(function (c) { return sqlLit(o[c]); }).join(', ') + ')';
            } else if (o.__state === 'deleted') {
                sql = 'DELETE FROM ' + o.__set + '\nWHERE Id = ' + o.Id;
            } else if (o.__state === 'unchanged' && o.__orig) {
                var changed = S.order.filter(function (c) { return o[c] !== o.__orig[c]; });
                if (changed.length) sql = 'UPDATE ' + o.__set + '\nSET ' + changed.map(function (c) { return c + ' = ' + sqlLit(o[c]); }).join(', ') + '\nWHERE Id = ' + o.Id;
            }
            if (!sql) return;
            try { db.exec(toSqlite(sql.replace(/\n/g, ' '))); }
            catch (err) { env.log.push({ sql: sql }); throw new LinqError('DbUpdateException: ' + friendlyError(err.message).replace(/<[^>]+>/g, ''), 0); }
            env.log.push({ sql: sql });
            count++;
            if (o.__state === 'added') { o.Id = db.exec('SELECT last_insert_rowid()')[0].values[0][0]; o.__state = 'unchanged'; }
            else if (o.__state === 'deleted') o.__state = 'detached';
            o.__orig = {};
            S.order.forEach(function (c) { o.__orig[c] = o[c]; });
        });
        env.tracked = env.tracked.filter(function (o) { return o.__state !== 'detached'; });
        env.saved = true;
        if (count) saveDb();
        else env.log.push({ note: 'SaveChanges: אין שינויים לשמור.' });
        return count;
    }

    function runLinq(text) {
        var env = { vars: {}, log: [], tracked: [], saved: false }, last, lastStmt, err = null;
        try {
            var prog = new Parser(tokenize(text)).program();
            if (!prog.length) return '<p class="lab-msg">העורך ריק. כתבו שאילתה, למשל <code class="inline">db.Products.ToList()</code>.</p>';
            prog.forEach(function (st) {
                lastStmt = st;
                if (st.k === 'var') { var v = evalExpr(st.e, env); if (v instanceof Query) v = run(v, env); env.vars[st.name] = v; last = undefined; }
                else if (st.k === 'assign') {
                    var tg = st.target;
                    if (tg.k !== 'member') throw new LinqError('אפשר לשנות רק שדה של אובייקט, למשל p.Price = 10.', st.line);
                    var obj = evalExpr(tg.target, env);
                    if (!obj || !obj.__entity) throw new LinqError(obj === null ? 'NullReferenceException: המשתנה ריק (null). אולי Find לא מצא את המוצר (או שכבר מחקתם אותו)?' : 'אפשר לשנות רק אובייקט שנטען מהמסד.', st.line);
                    if (tg.name === 'Id') throw new LinqError('את Id לא משנים: זה המזהה של השורה.', st.line);
                    if (!(tg.name in SCHEMA[obj.__set].cols)) checkProp(obj.__set, tg.name, st.line);
                    obj[tg.name] = evalExpr(st.e, env);
                    last = undefined;
                } else {
                    last = evalExpr(st.e, env);
                    if (last instanceof Query) last = run(last, env);
                }
            });
        } catch (e) {
            if (!(e instanceof LinqError)) throw e;
            err = e;
        }
        var html = '';
        if (env.log.length) {
            html += '<div class="lab-sqllog"><div class="lab-sqllog-title">ה-SQL שנשלח למסד (מה ש-Entity Framework עושה בשבילכם)</div>' +
                env.log.map(function (l) {
                    return l.sql ? '<pre class="lab-gen-pre"><code class="lab-gen">' + esc(l.sql) + '</code></pre>' : '<p class="lab-note">' + esc(l.note) + '</p>';
                }).join('') + '</div>';
        }
        if (err) return html + '<p class="lab-error">' + (err.pos ? 'שורה ' + err.pos + ': ' : '') + err.msg + '</p>';
        var pending = env.tracked.filter(function (o) {
            if (o.__state === 'added' || o.__state === 'deleted') return true;
            return o.__orig && SCHEMA[o.__set].order.some(function (c) { return o[c] !== o.__orig[c]; });
        });
        html += '<div class="lab-result-title">התוצאה</div>' + showValue(last, lastStmt);
        if (pending.length) html += '<p class="lab-warn">⚠️ יש שינויים שעוד לא נשמרו במסד. בלי <code class="inline">db.SaveChanges();</code> הם הולכים לאיבוד.</p>';
        return html;
    }

    function showValue(v, st) {
        if (v === undefined) {
            if (st && st.k === 'var') return '<p class="lab-msg">נשמר במשתנה <b>' + esc(st.name) + '</b>. כדי לראות אותו, כתבו בשורה האחרונה רק <code class="inline">' + esc(st.name) + '</code>.</p>';
            return '<p class="lab-msg">✓ בוצע.</p>';
        }
        if (v === null) return '<p class="lab-msg"><b>null</b>: לא נמצא כלום.</p>';
        if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') {
            var extra = st && st.e && st.e.k === 'call' && st.e.name === 'SaveChanges' ? ' (מספר השורות שנשמרו)' : '';
            return '<p class="lab-scalar">' + fmt(v) + extra + '</p>';
        }
        var list = Array.isArray(v) ? v : [v];
        if (!list.length) return '<p class="lab-msg">רשימה ריקה (0 תוצאות).</p>';
        if (typeof list[0] !== 'object' || list[0] === null) return resultTable(['ערך'], list.map(function (x) { return [x]; }));
        var cols = list[0].__anon || (list[0].__set ? SCHEMA[list[0].__set].order.slice() : Object.keys(list[0]));
        if (list[0].CategoryName !== undefined && cols.indexOf('CategoryName') < 0) cols.push('CategoryName');
        var labels = cols.map(function (c) { return c === 'CategoryName' ? 'Category.Name' : c; });
        var html = resultTable(labels, list.map(function (o) { return cols.map(function (c) { return o[c]; }); }));
        if (!Array.isArray(v)) html = html.replace('<p class="lab-count">שורה אחת</p>', '<p class="lab-count">אובייקט אחד</p>');
        return html;
    }

    // ---------- הטבלאות במסד + איפוס ----------
    function buildPanel(node) {
        node.className = 'db-panel';
        node.innerHTML = '<div class="db-panel-head"><strong>🗄️ המסד שלכם</strong>' +
            '<span class="db-panel-note">רץ בדפדפן שלכם בלבד. אפשר לשנות ולמחוק בלי לחשוש.</span>' +
            '<button type="button" class="db-reset">↺ איפוס המסד</button></div><div class="db-panel-body"><p class="lab-msg">טוען...</p></div>';
        var body = node.querySelector('.db-panel-body');
        var openSet = {};
        function draw() {
            var html = '';
            Object.keys(SCHEMA).forEach(function (t) {
                var r = db.exec('SELECT * FROM ' + t);
                var cols = r[0] ? r[0].columns : SCHEMA[t].order, rows = r[0] ? r[0].values : [];
                html += '<details class="db-table"' + (openSet[t] ? ' open' : '') + ' data-t="' + t + '"><summary><code>' + t + '</code> <span class="db-cols">(' + cols.join(', ') + ')</span> <span class="db-rows">' + rows.length + ' שורות</span></summary>' +
                    resultTable(cols, rows) + '</details>';
            });
            body.innerHTML = html;
            body.querySelectorAll('details').forEach(function (d) {
                d.addEventListener('toggle', function () { openSet[d.getAttribute('data-t')] = d.open; });
            });
        }
        node.querySelector('.db-reset').addEventListener('click', function () {
            getDb().then(function () { resetDb(); });
        });
        listeners.push(draw);
        getDb().then(draw).catch(function () { body.innerHTML = '<p class="lab-error">לא הצלחנו לטעון את מסד הנתונים. רעננו את העמוד.</p>'; });
    }

    document.querySelectorAll('.db-panel').forEach(buildPanel);
    document.querySelectorAll('.sql-lab').forEach(function (n) { buildLab(n, 'sql'); });
    document.querySelectorAll('.linq-lab').forEach(function (n) { buildLab(n, 'linq'); });
    // טעינה מוקדמת, כדי שההרצה הראשונה תהיה מהירה
    if (document.querySelector('.lab')) getDb().catch(function () { });

    // לבדיקות אוטומטיות
    window.__datalab = { runSql: function (s) { return getDb().then(function () { return runSql(s); }); }, runLinq: function (s) { return getDb().then(function () { return runLinq(s); }); }, reset: function () { return getDb().then(resetDb); } };
})();
