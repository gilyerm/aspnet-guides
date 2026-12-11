# The data pages: CRUD, SQL and LINQ, with live editors that run on a database in the student's browser.
# Run through build_web.py (it provides page, concept, table, c, code, box, html).

DATA_SCRIPTS = '\n<script src="../assets/datalab.js"></script>'
HOWTO_DATA = ('בעמוד יש <strong>מסד נתונים אמיתי שרץ בדפדפן שלכם</strong>, עם טבלת מוצרים וטבלת קטגוריות. '
              'כתבו פקודה בעורך ולחצו <strong>▶ הרצה</strong> (או <span class="keyboard">Ctrl</span>+<span class="keyboard">Enter</span>). '
              'כל השינויים נשמרים רק אצלכם, ואפשר למחוק הכול בלי לחשוש: <strong>↺ איפוס המסד</strong> מחזיר את נתוני ההתחלה.')


def lab(kind, src, title):
    return f'<div class="{kind}-lab" data-title="{html.escape(title)}">{html.escape(src.strip(chr(10)))}</div>'


def sqllab(src, title):
    return lab('sql', src, title)


def linqlab(src, title):
    return lab('linq', src, title)


PANEL = '<div class="db-panel"></div>'


def pair(sql_src, linq_src):
    return ('<div class="vs-pair">'
            f'<div><div class="vs-label">SQL</div>{code(sql_src, "sql")}</div>'
            f'<div><div class="vs-label">LINQ (C#)</div>{code(linq_src, "csharp")}</div>'
            '</div>')


# =====================================================================
# 1. CRUD
# =====================================================================
page('data-crud', 'מה זה CRUD?', 'ארבע הפעולות שכמעט כל אתר עושה על נתונים, ואיך כל אחת נראית ב-SQL, ב-C# ובאתר',
     '<strong>💡 על מה העמוד הזה?</strong> חנות, ספרייה, מערכת ציונים, רשת חברתית: מאחורי כמעט כל אתר יש מסד נתונים, '
     'ואותן ארבע פעולות חוזרות שוב ושוב. נכיר אותן כאן, לפני שבונים את המסד בפרויקט (<a href="13-database.html">מדריך 13</a>).',
     [
         ('1. ארבע פעולות {#four}', [
             concept('CRUD', 'ראשי תיבות של ארבע הפעולות על נתונים: <strong>C</strong>reate (יצירה), <strong>R</strong>ead (קריאה), <strong>U</strong>pdate (עדכון), <strong>D</strong>elete (מחיקה). מבטאים "קְרַאד".',
                     'דוגמה: "צריך לבנות CRUD למוצרים" פירושו: עמודים להוספת מוצר, להצגת המוצרים, לעריכה ולמחיקה.'),
             table(['אות', 'הפעולה', 'מה זה אומר', 'בחנות שלנו'], [
                 ['<strong>C</strong>', 'Create', 'יצירת שורה חדשה', 'המנהל מוסיף מוצר חדש'],
                 ['<strong>R</strong>', 'Read', 'קריאה והצגה של נתונים', 'רשימת המוצרים, עמוד הפרטים של מוצר'],
                 ['<strong>U</strong>', 'Update', 'שינוי שורה קיימת', 'המנהל משנה מחיר'],
                 ['<strong>D</strong>', 'Delete', 'מחיקת שורה', 'המנהל מוחק מוצר שכבר לא נמכר'],
             ]),
             '<p>שימו לב: <strong>Read</strong> הוא הכי נפוץ. כל מי שנכנס לאתר קורא נתונים, אבל רק מעטים (בדרך כלל מנהלים) יוצרים, משנים ומוחקים.</p>',
         ]),
         ('2. אותה פעולה בכל שכבה של האתר {#layers}', [
             '<p>כל פעולה עוברת דרך כמה "שכבות". המשתמש לוחץ על כפתור בעמוד, ה-Controller מקבל את הבקשה, Entity Framework מתרגם אותה ל-SQL, והמסד מבצע. זו אותה פעולה בדיוק, בארבע שפות:</p>',
             table(['פעולה', 'SQL (המסד)', 'Entity Framework (C#)', 'Action ב-Controller', 'העמוד שהמשתמש רואה'], [
                 ['<strong>Create</strong>', c('INSERT INTO'), c('Add') + ' ואז ' + c('SaveChanges'), c('Create'), 'טופס ריק, וכפתור "שמירה"'],
                 ['<strong>Read</strong>', c('SELECT'), c('ToList') + ', ' + c('Find'), c('Index') + ', ' + c('Details'), 'טבלה של מוצרים, עמוד של מוצר אחד'],
                 ['<strong>Update</strong>', c('UPDATE ... SET'), 'משנים שדה, ואז ' + c('SaveChanges'), c('Edit'), 'טופס עם הנתונים הקיימים'],
                 ['<strong>Delete</strong>', c('DELETE FROM'), c('Remove') + ' ואז ' + c('SaveChanges'), c('Delete'), '"בטוחים שרוצים למחוק?"'],
             ]),
             '<div class="explanation"><strong>💡 GET ו-POST:</strong> קריאה (Read) נעשית ב-GET: רק מבקשים עמוד. פעולות שמשנות נתונים (Create, Update, Delete) נשלחות ב-POST, מטופס, ולכן ל-Create, Edit ו-Delete יש בדרך כלל <strong>שני</strong> Actions: אחד שמציג את הטופס (GET), ואחד שמקבל אותו ושומר (POST). הסבר מלא: <a href="11-forms.html">מדריך 11</a>.</div>',
         ]),
         ('3. המסע של לחיצה אחת על "שמירה" {#journey}', [
             '<p>מה קורה מהרגע שהמנהל ממלא את טופס "מוצר חדש" ולוחץ "שמירה", ועד שהמוצר מופיע ברשימה?</p>',
             '<ul class="step-list">'
             '<li><strong>הדפדפן</strong> שולח את הטופס (POST) לכתובת ' + c('/Products/Create') + '.</li>'
             '<li><strong>ה-Controller:</strong> ה-Action ' + c('Create') + ' מקבל אובייקט ' + c('Product') + ' מלא בנתונים מהטופס, ובודק שהם תקינים.</li>'
             '<li><strong>Entity Framework (C#):</strong> ' + c('_context.Products.Add(product);') + ' ואז ' + c('_context.SaveChanges();') + '</li>'
             '<li><strong>SQL:</strong> Entity Framework כותב בשבילכם ' + c("INSERT INTO Products (Name, Price) VALUES (N'סרגל', 4)") + ' ושולח למסד.</li>'
             '<li><strong>המסד</strong> (SQL Server ב-LocalDB, על המחשב שלכם) שומר שורה חדשה, ונותן לה Id.</li>'
             '<li><strong>ה-Controller</strong> מפנה את הדפדפן לרשימה (' + c('RedirectToAction("Index")') + ').</li>'
             '<li><strong>Read:</strong> ה-Action ' + c('Index') + ' קורא את כל המוצרים (' + c('SELECT') + ') ומציג אותם, כולל החדש.</li>'
             '</ul>',
             '<div class="explanation"><strong>💡 למה זה חשוב לדעת?</strong> כשמשהו לא עובד, יודעים איפה לחפש: הטופס לא נשלח? הבעיה בעמוד. הגיע ל-Controller אבל לא נשמר? אולי שכחתם ' + c('SaveChanges') + '. נשמר אבל לא מופיע? הבעיה ב-Index או ב-View.</div>',
         ]),
         ('4. נסו בעצמכם: CRUD ב-SQL ובקוד {#try}', [
             '<p>הנה המסד שלכם. פתחו את הטבלה Products כדי לראות מה יש בה:</p>',
             PANEL,
             sqllab('''
-- C: יוצרים מוצר חדש
INSERT INTO Products (CategoryId, Price, Name)
VALUES (1, 15, N'מספריים');

-- R: קוראים את המוצרים הזולים
SELECT Name, Price FROM Products WHERE Price < 20;
''', 'נסו: הריצו, וראו שהמספריים הופיעו גם בטבלה למעלה. אחר כך שנו את השם או המחיר והריצו שוב'),
             '<p>ואותו דבר ב-C#, כמו שכותבים בפרויקט (כאן ' + c('db') + ' הוא המסד; בפרויקט הוא נקרא ' + c('_context') + '):</p>',
             linqlab('''
// U: מעדכנים את המחיר של המחברת (Id = 2)
var notebook = db.Products.Find(2);
notebook.Price = 10;
db.SaveChanges();
''', 'נסו: הריצו, ושימו לב ל-SQL ש-Entity Framework כתב בשבילכם. ואז מחקו את השורה `db.SaveChanges();` והריצו שוב'),
             '<p>את כל הפקודות נלמד לעומק בשני העמודים הבאים: <a href="data-sql.html">SQL</a> ו-<a href="data-linq.html">LINQ</a>.</p>',
         ]),
         ('5. ובפרויקט: הכול בלחיצת כפתור {#scaffolding}', [
             '<p>ב-Visual Studio יש כלי שיוצר את כל ה-CRUD בבת אחת: Controller עם כל ה-Actions, וחמישה Views (Index, Details, Create, Edit, Delete). זה נקרא Scaffolding: <a href="15-scaffolding.html">מדריך 15</a>. אחרי העמוד הזה תזהו בקוד שהוא יוצר את ארבע הפעולות.</p>',
             '<div class="exercise"><h3>✏️ תרגיל</h3><ol>'
             '<li>חשבו על אתר אחר: ספרייה. מה יהיו ה-C, R, U ו-D של ספרים? ושל השאלות של ספרים?</li>'
             '<li>באיזו פעולה צריך הכי הרבה זהירות, ולמה? (רמז: אין "בטל".)</li>'
             '<li>איזו פעולה צריכה להיות פתוחה לכל אחד, ואילו רק למנהל? (קשור ל<a href="17-users.html#admin-role">מדריך 17</a>.)</li>'
             '</ol></div>',
         ]),
     ],
     ['CRUD = Create, Read, Update, Delete: ארבע הפעולות על נתונים.',
      'כל פעולה קיימת בכל שכבה: עמוד, Action ב-Controller, Entity Framework, SQL.',
      'Read ב-GET. שינויים (Create, Update, Delete) ב-POST, ולכן יש להם שני Actions.',
      'Entity Framework כותב את ה-SQL בשבילנו, אבל רק כשקוראים ל-' + c('SaveChanges') + '.'],
     'ממשיכים ל<a href="data-sql.html">SQL: עבודה עם טבלאות</a>.',
     howto=HOWTO_DATA, scripts=DATA_SCRIPTS)


# =====================================================================
# 2. SQL
# =====================================================================
page('data-sql', 'SQL: עבודה עם טבלאות', 'לקרוא, לסנן, למיין ולשנות נתונים, עם מסד נתונים חי שרץ בדפדפן',
     '<strong>💡 על מה העמוד הזה?</strong> SQL היא השפה שבה מדברים עם מסד נתונים. בפרויקט, Entity Framework כותב אותה בשבילכם, '
     'אבל כדאי להבין אותה: כדי לבדוק מה באמת נשמר, לתקן נתונים, ולהבין שגיאות. הפקודות כאן כתובות כמו ב-SQL Server, המסד של הפרויקט שלכם.',
     [
         ('1. טבלה, שורה, עמודה {#tables}', [
             concept('מסד נתונים וטבלה', 'מסד נתונים הוא אוסף של טבלאות. כל <strong>טבלה</strong> שומרת סוג אחד של דברים (מוצרים, קטגוריות, משתמשים). כל <strong>שורה</strong> היא דבר אחד (מוצר אחד), וכל <strong>עמודה</strong> היא תכונה (שם, מחיר).',
                     'דוגמה: בטבלה Products, השורה של "תיק גב" היא מוצר אחד, והעמודה Price שומרת את המחיר של כל המוצרים.'),
             concept('מפתח ראשי (Id)', 'עמודה שהערך שלה שונה בכל שורה, כדי שאפשר יהיה להצביע על שורה אחת בדיוק. המסד נותן אותו לבד כשמוסיפים שורה.',
                     'דוגמה: "המוצר שה-Id שלו 3" הוא תמיד תיק הגב, גם אם יש שני מוצרים בשם "תיק גב".'),
             concept('NULL', 'ערך "ריק": אין שם כלום. זה לא 0 ולא טקסט ריק.',
                     'דוגמה: לקלמר אין תיאור, ולכן ב-Description שלו כתוב NULL.'),
             '<p>זה המסד שלכם. לחצו על שם של טבלה כדי לפתוח אותה:</p>',
             PANEL,
             '<p class="change-note">שימו לב לעמודה ' + c('CategoryId') + ' בטבלת המוצרים: היא מכילה את ה-Id של הקטגוריה מהטבלה השנייה. כך מקשרים בין טבלאות (<a href="14-relationships.html">מדריך 14</a>).</p>',
         ]),
         ('2. SELECT: לקרוא נתונים {#select}', [
             '<p>הפקודה הכי נפוצה. ' + c('SELECT') + ' אומר <strong>אילו עמודות</strong>, ו-' + c('FROM') + ' אומר <strong>מאיזו טבלה</strong>. הכוכבית ' + c('*') + ' = כל העמודות.</p>',
             sqllab('SELECT * FROM Products;', 'נסו: הריצו. ואז החליפו את `*` ב-`Name, Price` כדי לקבל רק שתי עמודות'),
             '<div class="explanation"><strong>💡 כמה כללים:</strong> מילות SQL (SELECT, FROM) אפשר לכתוב באותיות גדולות או קטנות, אבל נהוג גדולות כדי להבדיל אותן משמות. הנקודה-פסיק ' + c(';') + ' בסוף מסמנת שהפקודה נגמרה. אפשר לפרוס פקודה על כמה שורות.</div>',
         ]),
         ('3. WHERE: לסנן {#where}', [
             '<p>' + c('WHERE') + ' משאיר רק את השורות שמתאימות לתנאי:</p>',
             sqllab('''
SELECT Name, Price
FROM Products
WHERE Price > 50;
''', 'נסו: שנו את 50 ל-10. ואז נסו `WHERE CategoryId = 3`'),
             table(['כותבים', 'פירוש', 'דוגמה'], [
                 [c('=') + ', ' + c('<>'), 'שווה, שונה', c('WHERE CategoryId = 1')],
                 [c('>') + ', ' + c('<') + ', ' + c('>=') + ', ' + c('<='), 'גדול, קטן, גדול-שווה, קטן-שווה', c('WHERE Price <= 10')],
                 [c('AND') + ', ' + c('OR'), 'גם וגם, או', c('WHERE Price > 10 AND CategoryId = 1')],
                 [c('LIKE'), 'טקסט שמתאים לתבנית. ' + c('%') + ' = "כל דבר"', c("WHERE Name LIKE N'%מח%'")],
                 [c('IS NULL') + ', ' + c('IS NOT NULL'), 'ריק, לא ריק (לא כותבים ' + c('= NULL') + '!)', c('WHERE Description IS NULL')],
             ]),
             '<div class="warning"><strong>⚠️ טקסט בגרשיים, ועברית עם N.</strong> טקסט כותבים בין גרשים בודדים: ' + c("'עט כחול'") + '. ב-SQL Server, טקסט בעברית כותבים עם ' + c('N') + ' לפני הגרש: ' + c("N'עט כחול'") + '. בלי ה-N, העברית עלולה להישמר כסימני שאלה (????). בעורך כאן שתי הדרכים עובדות.</div>',
             sqllab('''
SELECT * FROM Products
WHERE Name LIKE N'%מח%';
''', 'נסו: מצאו את כל המוצרים שהשם שלהם מתחיל ב-ת (רמז: `N\'ת%\'`)'),
             sqllab('''
SELECT Name, Description
FROM Products
WHERE Description IS NULL;
''', 'נסו: אילו מוצרים בלי תיאור? ואילו מוצרים בלי קטגוריה?'),
         ]),
         ('4. ORDER BY ו-TOP: למיין ולהגביל {#order}', [
             '<p>' + c('ORDER BY') + ' ממיין. ' + c('ASC') + ' = מהקטן לגדול (ברירת המחדל), ' + c('DESC') + ' = מהגדול לקטן. ' + c('TOP 3') + ' לוקח רק את 3 הראשונות.</p>',
             sqllab('''
SELECT TOP 3 Name, Price
FROM Products
ORDER BY Price DESC;
''', 'נסו: מה הם 3 המוצרים הזולים ביותר? ואחר כך מיינו לפי `Name`'),
             '<p class="change-note">הסדר קבוע: ' + c('SELECT ... FROM ... WHERE ... ORDER BY ...') + '. במסדים אחרים (MySQL, SQLite) כותבים ' + c('LIMIT 3') + ' בסוף במקום ' + c('TOP 3') + '.</p>',
         ]),
         ('5. ספירה וחישובים {#aggregate}', [
             table(['כותבים', 'מחזיר'], [
                 [c('COUNT(*)'), 'כמה שורות'],
                 [c('SUM(Price)'), 'סכום'],
                 [c('AVG(Price)'), 'ממוצע'],
                 [c('MIN(Price)') + ', ' + c('MAX(Price)'), 'הכי קטן, הכי גדול'],
             ]),
             sqllab('''
SELECT COUNT(*) AS HowMany, AVG(Price) AS Average, MAX(Price) AS Highest
FROM Products
WHERE CategoryId = 3;
''', 'נסו: כמה מוצרים יש בכלל? מה סכום המחירים של ציוד הכתיבה (`CategoryId = 1`)?'),
             '<p class="change-note">' + c('AS') + ' נותן לעמודה בתוצאה שם קריא.</p>',
         ]),
         ('6. JOIN: שתי טבלאות יחד {#join}', [
             '<p>בטבלת המוצרים יש רק ' + c('CategoryId') + ' (מספר). כדי לראות את <strong>שם</strong> הקטגוריה, מחברים את שתי הטבלאות: לכל מוצר, מוצאים את הקטגוריה שה-Id שלה שווה ל-CategoryId שלו.</p>',
             sqllab('''
SELECT p.Name, p.Price, c.Name AS Category
FROM Products AS p
JOIN Categories AS c ON p.CategoryId = c.Id;
''', 'נסו: הוסיפו `WHERE c.Name = N\'תיקים\'`. ואז החליפו `JOIN` ב-`LEFT JOIN`, וחפשו את המדבקות'),
             table(['חלק', 'פירוש'], [
                 [c('Products AS p'), 'כינוי קצר לטבלה, כדי לכתוב ' + c('p.Name') + ' ולא ' + c('Products.Name') + '.'],
                 [c('ON p.CategoryId = c.Id'), 'איך מתאימים שורה לשורה: לפי המפתח הזר.'],
                 [c('JOIN'), 'רק מוצרים שיש להם קטגוריה.'],
                 [c('LEFT JOIN'), 'כל המוצרים, גם בלי קטגוריה (שם הקטגוריה יהיה NULL).'],
             ]),
         ]),
         ('7. שינוי נתונים: INSERT, UPDATE, DELETE {#modify}', [
             '<div class="warning"><strong>⚠️ כאן אפשר להרוס, ובמסד אמיתי אין "בטל".</strong> לכן, לפני כל ' + c('UPDATE') + ' או ' + c('DELETE') + ': הריצו קודם ' + c('SELECT') + ' עם אותו ' + c('WHERE') + ', וודאו שהוא מוצא בדיוק את השורות שרציתם. כאן, אם משהו השתבש: ↺ איפוס המסד.</div>',
             '<h3 id="insert">INSERT: הוספת שורה</h3>',
             sqllab('''
INSERT INTO Products (CategoryId, Price, Name, Description)
VALUES (1, 3, N'מחק', N'מחק לבן');

SELECT * FROM Products WHERE Name = N'מחק';
''', 'נסו: הוסיפו מוצר משלכם. שימו לב: את `Id` לא כותבים, המסד נותן אותו לבד'),
             '<p class="change-note">את העמודות אפשר לכתוב בכל סדר, אבל הערכים ב-' + c('VALUES') + ' חייבים להיות באותו סדר בדיוק. עמודה שלא כתבתם תקבל NULL, ואם אסור לה להיות ריקה (כמו Name) תקבלו שגיאה.</p>',
             '<h3 id="update">UPDATE: שינוי שורות קיימות</h3>',
             sqllab('''
UPDATE Products
SET Price = 99, Description = N'מבצע!'
WHERE Id = 3;

SELECT * FROM Products WHERE Id = 3;
''', 'נסו: העלו ב-10 את המחיר של כל המחשבים ואביזרים (רמז: `SET Price = Price + 10 WHERE CategoryId = 3`)'),
             '<h3 id="delete">DELETE: מחיקת שורות</h3>',
             sqllab('''
DELETE FROM Products
WHERE Id = 8;
''', 'נסו: מחקו את המוצר שה-Id שלו 8. ואז נסו למחוק את הקטגוריה 1 (`DELETE FROM Categories WHERE Id = 1`) וקראו את השגיאה'),
             '<div class="explanation"><strong>💡 למה אי אפשר למחוק את הקטגוריה?</strong> כי יש מוצרים ש-CategoryId שלהם מצביע עליה. המסד שומר על הקשר בין הטבלאות ולא מוכן להשאיר מוצרים עם קטגוריה שלא קיימת. צריך קודם למחוק (או להעביר) את המוצרים שלה.</div>',
             sqllab('''
-- זהירות! נסו, ואז לחצו "איפוס המסד"
UPDATE Products SET Price = 1;
''', 'נסו (בזהירות): מה קורה כששוכחים `WHERE`?'),
         ]),
         ('8. SQL Injection: למה לא מדביקים קלט לתוך פקודה {#injection}', [
             '<p>נניח שבאתר יש תיבת חיפוש, והקוד בונה את פקודת ה-SQL ככה, על ידי חיבור טקסטים:</p>',
             code('''// ❌ מסוכן! מה שהמשתמש הקליד נכנס ישר לתוך הפקודה
string sql = "SELECT * FROM Products WHERE Name = '" + search + "'";''', 'csharp'),
             '<p>משתמש רגיל מקליד ' + c('עט') + ', והפקודה היא ' + c("SELECT * FROM Products WHERE Name = 'עט'") + '. אבל מה אם מישהו מקליד ' + c("' OR '1'='1") + '?</p>',
             sqllab("SELECT * FROM Products WHERE Name = '' OR '1'='1';", "נסו: הריצו. התנאי '1'='1' תמיד נכון, ולכן חזרו כל המוצרים, למרות שאין מוצר בלי שם"),
             concept('SQL Injection (הזרקת SQL)', 'התקפה שבה המשתמש מקליד קטע של SQL בתוך שדה בטופס, והוא הופך לחלק מהפקודה. ככה אפשר לעקוף בדיקת סיסמה, לקרוא נתונים של אחרים, ואפילו למחוק טבלאות.',
                     'דוגמה: בטופס התחברות שבנוי ככה, הקלדה של ' + c("' OR '1'='1' --") + ' בשדה האימייל יכולה להכניס בלי סיסמה. ה-' + c('--') + ' הופך את שאר הפקודה להערה.'),
             sqllab("SELECT * FROM Products WHERE Name = ''; DELETE FROM Products; --';", 'נסו (ואז ↺ איפוס המסד): משתמש הקליד בחיפוש פקודה שלמה, ומחק את כל המוצרים'),
             '<p><strong>הפתרון: פרמטרים.</strong> במקום להדביק את הקלט לתוך הפקודה, שמים בפקודה "מקום שמור" (' + c('@search') + '), ושולחים את הערך בנפרד. המסד מתייחס אליו תמיד כאל ערך, ואף פעם לא כאל חלק מהפקודה:</p>',
             code('''// ✅ בטוח: הערך נשלח כפרמטר
var cmd = new SqlCommand("SELECT * FROM Products WHERE Name = @search", conn);
cmd.Parameters.AddWithValue("@search", search);''', 'csharp'),
             '<div class="explanation"><strong>💡 ובפרויקט שלכם?</strong> LINQ ו-Entity Framework תמיד שולחים ערכים כפרמטרים, ולכן ' + c('_context.Products.Where(p => p.Name == search)') + ' מוגן לבד. גם עמודי ההתחברות של Identity מוגנים. הסכנה קיימת רק כשכותבים SQL כטקסט בעצמכם (<a href="data-linq.html#adonet">הדרך של ספר הלימוד</a>).</div>',
         ]),
         ('9. במסד האמיתי של הפרויקט {#real-db}', [
             '<p>את אותן פקודות אפשר להריץ על המסד של הפרויקט שלכם, ישר מ-Visual Studio. זכרו: המסד <strong>לא נמצא בתיקיית הפרויקט</strong>, אלא ב-SQL Server LocalDB על המחשב (ולכן במחשב אחר הוא ריק, עד שמריצים Update-Database).</p>',
             '<ul class="step-list">'
             '<li>תפריט <strong>View</strong> ← <strong>SQL Server Object Explorer</strong>.</li>'
             '<li>פתחו: ' + c('(localdb)\\MSSQLLocalDB') + ' ← <strong>Databases</strong> ← המסד של הפרויקט (השם מתחיל ב-' + c('aspnet-') + ' ושם הפרויקט).</li>'
             '<li>קליק ימני על המסד ← <strong>New Query</strong>. נפתח חלון לכתיבת SQL.</li>'
             '<li>כתבו פקודה, למשל ' + c('SELECT * FROM Products') + ', ולחצו על ▶ (או <span class="keyboard">Ctrl</span>+<span class="keyboard">Shift</span>+<span class="keyboard">E</span>). התוצאה מופיעה למטה.</li>'
             '</ul>',
             '<p>שאילתות שימושיות במסד האמיתי:</p>',
             code('''-- מי נרשם לאתר?
SELECT Id, Email FROM AspNetUsers;

-- המוצרים האחרונים שנוספו
SELECT TOP 5 * FROM Products ORDER BY Id DESC;''', 'sql'),
             '<div class="warning"><strong>⚠️ במסד האמיתי:</strong> בדיקות (' + c('SELECT') + ') תמיד בסדר. שינויים עדיף לעשות דרך האתר או הקוד. ואל תיגעו בטבלה ' + c('__EFMigrationsHistory') + ': Entity Framework משתמש בה כדי לדעת אילו Migrations כבר רצו.</div>',
             '''<div class="troubleshoot">
        <h3>🔧 אם זה לא עובד</h3>
        <ul>
            <li><strong>"אין טבלה בשם...":</strong> בדקו את האיות. הטבלאות נקראות בשם של ה-DbSet, ברבים: ''' + c('Products') + ''' ולא ''' + c('Product') + '''.</li>
            <li><strong>"אין עמודה בשם...":</strong> טעות באיות, או ששכחתם גרשיים סביב טקסט: ''' + c("WHERE Name = 'עט'") + ''' ולא ''' + c('WHERE Name = עט') + '''.</li>
            <li><strong>שגיאת כתיבה (syntax error):</strong> בדקו את הסדר (SELECT, FROM, WHERE, ORDER BY), פסיקים בין עמודות, ושאין פסיק לפני FROM.</li>
            <li><strong>העברית נשמרה כ-????:</strong> במסד האמיתי, כתבו N לפני הגרש: ''' + c("N'טקסט'") + '''.</li>
            <li><strong>הרסתי את המסד בעמוד הזה:</strong> ↺ איפוס המסד. במסד של הפרויקט אין כפתור כזה, ולכן שם זהירות!</li>
        </ul>
    </div>''',
             '<div class="exercise"><h3>✏️ תרגיל</h3><ol>'
             '<li>הציגו את שמות המוצרים שעולים בין 10 ל-60 ₪, מהזול ליקר.</li>'
             '<li>כמה מוצרים יש בקטגוריה "מחשבים ואביזרים"? (נסו גם עם JOIN, לפי השם של הקטגוריה.)</li>'
             '<li>הוסיפו קטגוריה חדשה "משחקים", ואז הוסיפו לה שני מוצרים.</li>'
             '<li>הורידו ב-5 ₪ את המחיר של כל המוצרים שעולים יותר מ-100. בדקו קודם עם SELECT!</li>'
             '<li>מחקו את כל המוצרים שאין להם תיאור.</li>'
             '</ol></div>',
         ]),
     ],
     [c('SELECT') + ' עמודות ' + c('FROM') + ' טבלה ' + c('WHERE') + ' תנאי ' + c('ORDER BY') + ' עמודה. ' + c('TOP n') + ' מגביל.',
      'טקסט בגרשיים, ובעברית עם N: ' + c("N'עט'") + '. ריק בודקים עם ' + c('IS NULL') + '.',
      c('COUNT') + ', ' + c('SUM') + ', ' + c('AVG') + ', ' + c('MIN') + ', ' + c('MAX') + ' מחשבים, ו-' + c('JOIN ... ON') + ' מחבר טבלאות.',
      c('INSERT') + ' מוסיף, ' + c('UPDATE') + ' משנה, ' + c('DELETE') + ' מוחק. בלי ' + c('WHERE') + ' הם פועלים על כל הטבלה!',
      'במסד של הפרויקט: SQL Server Object Explorer ← New Query.'],
     'ממשיכים ל<a href="data-linq.html">LINQ: אותן שאלות ב-C#</a>.',
     howto=HOWTO_DATA, scripts=DATA_SCRIPTS)


# =====================================================================
# 3. LINQ
# =====================================================================
page('data-linq', 'LINQ ו-SQL: אותה שאלה בשתי שפות', 'כותבים שאילתות ב-C#, ורואים את ה-SQL ש-Entity Framework יוצר מהן',
     '<strong>💡 על מה העמוד הזה?</strong> בפרויקט לא כותבים SQL. כותבים <strong>LINQ</strong>, שאילתות ב-C#, ו-Entity Framework מתרגם אותן ל-SQL ושולח למסד. '
     'כאן תראו את שתי השפות זו ליד זו. מומלץ לעבור קודם על <a href="data-sql.html">עמוד ה-SQL</a>.',
     [
         ('1. מה זה LINQ? {#what}', [
             concept('LINQ', 'דרך לכתוב שאילתות על נתונים בתוך C#. במקום לכתוב SQL כטקסט, כותבים קוד רגיל עם נקודות: ' + c('db.Products.Where(...).OrderBy(...)') + '. Visual Studio מכיר את השמות, משלים אותם ומסמן שגיאות כבר בזמן הכתיבה.',
                     'דוגמה: ' + c('db.Products.Where(p => p.Price > 50).ToList()') + ' = "תביא את רשימת המוצרים שהמחיר שלהם גדול מ-50".'),
             concept('למדה (Lambda): p => ...', 'פונקציה קטנה שכותבים במקום. ' + c('p => p.Price > 50') + ' קוראים: "בשביל כל מוצר p, בדוק אם המחיר שלו גדול מ-50". את השם ' + c('p') + ' בוחרים בעצמכם (מקובל: האות הראשונה של הטבלה).',
                     'דוגמה: ' + c('Where(p => p.Price > 50)') + ' ו-' + c('Where(product => product.Price > 50)') + ' עושים בדיוק אותו דבר.'),
             '<div class="explanation"><strong>💡 ' + c('db') + ' בעמוד הזה = ' + c('_context') + ' בפרויקט.</strong> בעורך כאן, ' + c('db') + ' הוא המסד. בפרויקט שלכם, ב-Controller, המסד נקרא בדרך כלל ' + c('_context') + ' (ה-ApplicationDbContext מ<a href="13-database.html#dbset">מדריך 13</a>). כל השאר זהה.</div>',
             PANEL,
         ]),
         ('2. טבלת השוואה: SQL מול LINQ {#compare}', [
             table(['מה רוצים', 'SQL', 'LINQ (C#)'], [
                 ['את כל המוצרים', c('SELECT * FROM Products'), c('db.Products.ToList()')],
                 ['רק חלק מהשורות', c('WHERE Price > 50'), c('.Where(p => p.Price > 50)')],
                 ['שווה, שונה', c('=') + ', ' + c('<>'), c('==') + ', ' + c('!=')],
                 ['גם, או, לא', c('AND') + ', ' + c('OR') + ', ' + c('NOT'), c('&&') + ', ' + c('||') + ', ' + c('!')],
                 ['טקסט', c("N'עט'") + ' (גרשיים)', c('"עט"') + ' (מירכאות)'],
                 ['טקסט שמכיל', c("LIKE N'%מח%'"), c('.Contains("מח")')],
                 ['ריק', c('IS NULL'), c('== null')],
                 ['מיון', c('ORDER BY Price') + ' / ' + c('DESC'), c('.OrderBy(p => p.Price)') + ' / ' + c('.OrderByDescending(...)')],
                 ['רק 3 הראשונים', c('TOP 3'), c('.Take(3)')],
                 ['רק עמודות מסוימות', c('SELECT Name, Price'), c('.Select(p => new { p.Name, p.Price })')],
                 ['כמה יש', c('COUNT(*)'), c('.Count()')],
                 ['סכום, ממוצע, מקסימום', c('SUM') + ', ' + c('AVG') + ', ' + c('MAX'), c('.Sum(...)') + ', ' + c('.Average(...)') + ', ' + c('.Max(...)')],
                 ['שורה אחת לפי Id', c('WHERE Id = 3'), c('.Find(3)')],
                 ['השורה הראשונה שמתאימה', c('SELECT TOP 1 ... WHERE ...'), c('.FirstOrDefault(p => ...)')],
                 ['יחד עם הקטגוריה', c('JOIN Categories ...'), c('.Include(p => p.Category)')],
                 ['הוספה', c('INSERT INTO ...'), c('.Add(...)') + ' + ' + c('SaveChanges()')],
                 ['שינוי', c('UPDATE ... SET ...'), 'משנים שדה + ' + c('SaveChanges()')],
                 ['מחיקה', c('DELETE FROM ...'), c('.Remove(...)') + ' + ' + c('SaveChanges()')],
             ]),
             '<div class="warning"><strong>⚠️ ההבדלים שמפילים הכי הרבה:</strong> ב-C# כותבים ' + c('==') + ' (שני סימני שוויון) ולא ' + c('=') + ', טקסט במירכאות ' + c('"..."') + ' ולא בגרשיים, ו-C# <strong>רגישה לאותיות גדולות וקטנות</strong>: ' + c('p.Price') + ' עובד, ' + c('p.price') + ' לא.</div>',
         ]),
         ('3. העורך החי: כותבים LINQ ורואים SQL {#editor}', [
             '<p>בכל הרצה תראו שלושה דברים: את ה-LINQ שכתבתם, את ה-SQL ש-Entity Framework יוצר ממנו, ואת התוצאה מהמסד.</p>',
             pair('SELECT * FROM Products\nWHERE Price > 50\nORDER BY Price DESC', 'db.Products\n    .Where(p => p.Price > 50)\n    .OrderByDescending(p => p.Price)\n    .ToList()'),
             linqlab('''
db.Products
    .Where(p => p.Price > 50)
    .OrderByDescending(p => p.Price)
    .ToList()
''', 'נסו: שנו את 50 ל-10. הוסיפו לתנאי `&& p.CategoryId == 1`. מה קרה ל-SQL?'),
             '<h3 id="select">Select: רק חלק מהעמודות</h3>',
             linqlab('''
db.Products
    .Where(p => p.Name.Contains("מח"))
    .Select(p => new { p.Name, p.Price })
    .ToList()
''', 'נסו: החליפו את `"מח"` ב-`"ת"`. ואז הוסיפו לתוך ה-`new { }` גם את `p.Description`'),
             '<h3 id="count">ספירה וחישובים</h3>',
             linqlab('''
db.Products.Count(p => p.Price < 20)
''', 'נסו: `Average(p => p.Price)`, `Max(p => p.Price)`, ו-`Any(p => p.Price > 100)`'),
             '<h3 id="first">First, FirstOrDefault ו-Find</h3>',
             '<p>כשרוצים <strong>שורה אחת</strong> ולא רשימה:</p>',
             table(['כותבים', 'אם נמצא', 'אם לא נמצא'], [
                 [c('Find(3)'), 'השורה שה-Id שלה 3', c('null')],
                 [c('FirstOrDefault(p => ...)'), 'השורה הראשונה שמתאימה', c('null')],
                 [c('First(p => ...)'), 'השורה הראשונה שמתאימה', 'שגיאה! (InvalidOperationException)'],
             ]),
             linqlab('''
db.Products.FirstOrDefault(p => p.Price > 1000)
''', 'נסו: החליפו `FirstOrDefault` ב-`First`, וקראו את השגיאה. ואז נסו `db.Products.Find(3)`'),
             '<p class="change-note">בגלל זה בפרויקט כמעט תמיד משתמשים ב-' + c('Find') + ' או ב-' + c('FirstOrDefault') + ', ואז בודקים: ' + c('if (product == null) return NotFound();') + '</p>',
             '<h3 id="include">Include: יחד עם הקטגוריה</h3>',
             pair('SELECT p.*, c.Name\nFROM Products AS p\nLEFT JOIN Categories AS c\n    ON p.CategoryId = c.Id', 'db.Products\n    .Include(p => p.Category)\n    .ToList()'),
             linqlab('''
db.Products
    .Select(p => new { p.Name, Category = p.Category.Name })
    .ToList()
''', 'נסו: הוסיפו `.Where(p => p.Category.Name == "תיקים")` לפני ה-`Select`. איפה מופיע ה-JOIN ב-SQL?'),
         ]),
         ('4. שינוי נתונים: Add, שינוי, Remove ו-SaveChanges {#savechanges}', [
             concept('SaveChanges', 'Entity Framework "זוכר" כל שינוי שעשיתם (הוספה, שינוי שדה, מחיקה), אבל <strong>לא שולח כלום למסד</strong> עד שקוראים ל-' + c('SaveChanges()') + '. רק אז הוא כותב את ה-INSERT, UPDATE או DELETE ושולח.',
                     'דוגמה: אם שכחתם ' + c('SaveChanges') + ', הקוד רץ בלי שגיאה, אבל כלום לא נשמר. זו אחת הטעויות הנפוצות!'),
             '<h3 id="add">Create: הוספה</h3>',
             pair("INSERT INTO Products (Name, Price, CategoryId)\nVALUES (N'סרגל משולש', 9, 1)", 'db.Products.Add(new Product\n{\n    Name = "סרגל משולש",\n    Price = 9,\n    CategoryId = 1\n});\ndb.SaveChanges();'),
             linqlab('''
db.Products.Add(new Product { Name = "סרגל משולש", Price = 9, CategoryId = 1 });
db.SaveChanges();
''', 'נסו: הריצו, וחפשו את המוצר בטבלה למעלה. ואז מחקו את `db.SaveChanges();` והריצו שוב'),
             '<h3 id="update">Update: שינוי</h3>',
             '<p>טוענים את השורה, משנים שדה כמו במשתנה רגיל, ושומרים. Entity Framework בודק מה השתנה, ושולח ' + c('UPDATE') + ' רק על השדה הזה:</p>',
             linqlab('''
var bag = db.Products.Find(3);
bag.Price = 79;
bag.Description = "מבצע!";
db.SaveChanges();
''', 'נסו: שנו את המחיר של המחשבון (`Id = 5`). מה יקרה אם תכתבו `Find(99)`?'),
             '<h3 id="remove">Delete: מחיקה</h3>',
             linqlab('''
var item = db.Products.Find(8);
db.Products.Remove(item);
db.SaveChanges();
''', 'נסו: מחקו מוצר אחר. ואז נסו למחוק קטגוריה: `var cat = db.Categories.Find(1);` ...'),
         ]),
         ('5. בפרויקט האמיתי {#in-project}', [
             '<p>ב-Controller זה נראה כך. שימו לב לשני הבדלים מהעורך: ' + c('_context') + ' במקום ' + c('db') + ', ו-' + c('Async') + ' עם ' + c('await') + ':</p>',
             code('''public async Task<IActionResult> Index()
{
    var products = await _context.Products
        .Where(p => p.Price > 50)
        .OrderBy(p => p.Name)
        .ToListAsync();

    return View(products);
}''', 'csharp'),
             concept('ToListAsync, FindAsync, SaveChangesAsync', 'אותן פעולות בדיוק, בגרסה ש"לא תוקעת" את השרת בזמן שמחכים למסד. כותבים ' + c('await') + ' לפניהן, ו-' + c('async Task') + ' בכותרת של ה-Action. כך הקוד ש-Scaffolding יוצר נראה (<a href="15-scaffolding.html">מדריך 15</a>).',
                     'דוגמה: ' + c('db.Products.Find(3)') + ' בעורך = ' + c('await _context.Products.FindAsync(3)') + ' בפרויקט.'),
             '<div class="explanation"><strong>💡 רוצים לראות את ה-SQL גם בפרויקט?</strong> כשהאתר רץ, פתחו את חלון <strong>Output</strong> (View ← Output) ובחרו ב-"Show output from" את שם הפרויקט (ASP.NET Core Web Server). כל שאילתה מופיעה שם בשורה שמתחילה ב-' + c('Executed DbCommand') + ', עם ה-SQL שנשלח.</div>',
             '<p>חיפוש, סינון ומיון בעמוד אמיתי: <a href="adv-b-search.html">מתקדם ב</a>.</p>',
             '<div class="explanation"><strong>ℹ️ על העורך באתר:</strong> הוא לא מריץ C# אמיתי. הוא מבין את החלק של LINQ שבעמוד הזה (Where, OrderBy, Select, Include, Take, Skip, Count, Sum, Average, Max, Min, Any, First, FirstOrDefault, Find, ToList, Add, Remove, SaveChanges) ומתרגם אותו ל-SQL בדיוק כמו Entity Framework. פעולות אחרות (למשל GroupBy) עובדות בפרויקט, אבל לא בעורך.</div>',
             '''<div class="troubleshoot">
        <h3>🔧 אם זה לא עובד</h3>
        <ul>
            <li><strong>הקוד רץ, אבל כלום לא נשמר:</strong> שכחתם ''' + c('SaveChanges()') + ''' (בפרויקט: ''' + c('await _context.SaveChangesAsync();') + ''').</li>
            <li><strong>"does not contain a definition for 'price'":</strong> אותיות גדולות וקטנות. ''' + c('Price') + ''', לא ''' + c('price') + '''.</li>
            <li><strong>NullReferenceException אחרי Find או FirstOrDefault:</strong> לא נמצאה שורה, והמשתנה הוא null. בדקו ''' + c('if (x == null)') + ''' לפני שמשתמשים בו.</li>
            <li><strong>InvalidOperationException: Sequence contains no elements:</strong> השתמשתם ב-''' + c('First') + ''' ואין תוצאה. החליפו ב-''' + c('FirstOrDefault') + '''.</li>
            <li><strong>p.Category הוא null, למרות שיש CategoryId:</strong> שכחתם ''' + c('.Include(p => p.Category)') + '''.</li>
            <li><strong>Where או ToListAsync לא מוכרים בפרויקט:</strong> חסרה שורה בראש הקובץ: ''' + c('using Microsoft.EntityFrameworkCore;') + '''.</li>
        </ul>
    </div>''',
             '<div class="exercise"><h3>✏️ תרגיל</h3><p>כתבו כל שאילתה פעם ב-SQL (בעורך של <a href="data-sql.html">עמוד ה-SQL</a>) ופעם ב-LINQ (כאן), והשוו את ה-SQL שיצא:</p><ol>'
             '<li>שמות ומחירים של המוצרים שעולים פחות מ-30 ₪, מהזול ליקר.</li>'
             '<li>כמה מוצרים יש בקטגוריה 3?</li>'
             '<li>המוצר היקר ביותר (רמז: ' + c('OrderByDescending') + ' ואז ' + c('FirstOrDefault()') + ').</li>'
             '<li>כל המוצרים עם שם הקטגוריה שלהם.</li>'
             '<li>הוסיפו מוצר, שנו את המחיר שלו, ומחקו אותו: שלוש פעולות, עם ' + c('SaveChanges') + ' אחרי כל אחת.</li>'
             '</ol></div>',
         ]),
         ('6. הדרך של ספר הלימוד: SQL מתוך C# (ADO.NET) {#adonet}', [
             '<p>לפני Entity Framework כתבו את פקודות ה-SQL כטקסט בתוך C#, ושלחו אותן למסד בעצמם. כך עובד ספר הלימוד של הבגרות, ושווה להכיר את זה. בפרויקט שלכם ממשיכים עם LINQ.</p>',
             concept('גישה מחוברת וגישה מנותקת', '<strong>מחוברת</strong>: פותחים חיבור למסד וקוראים את התוצאה שורה אחרי שורה, כל עוד החיבור פתוח (' + c('SqlDataReader') + '). <strong>מנותקת</strong>: מעתיקים את כל התוצאה לטבלה בזיכרון (' + c('DataSet') + '), סוגרים את החיבור, ועובדים על העותק.',
                     'דוגמה: מחוברת זה כמו לקרוא ספר בספרייה, דף אחרי דף, בלי לצאת. מנותקת זה לצלם את הפרקים שצריך ולקרוא בבית.'),
             '<p>שתי הדרכים ב-Controller אחד. בראש הקובץ צריך ' + c('using Microsoft.Data.SqlClient;') + ' ו-' + c('using System.Data;') + ':</p>',
             code('''public class OldWayController : Controller
{
    private readonly string _connectionString;

    // מקבלים את "כתובת" המסד מ-appsettings.json
    public OldWayController(IConfiguration config)
    {
        _connectionString = config.GetConnectionString("DefaultConnection");
    }

    // גישה מחוברת: קוראים שורה אחרי שורה
    public IActionResult Connected()
    {
        var names = new List<string>();
        using (var conn = new SqlConnection(_connectionString))
        {
            conn.Open();
            var cmd = new SqlCommand("SELECT Name FROM Products WHERE Price > @min", conn);
            cmd.Parameters.AddWithValue("@min", 50);
            using (var reader = cmd.ExecuteReader())
            {
                while (reader.Read())
                {
                    names.Add(reader["Name"].ToString());
                }
            }
        }
        return View(names);
    }

    // גישה מנותקת: ממלאים DataSet, והחיבור נסגר
    public IActionResult Disconnected()
    {
        var ds = new DataSet();
        using (var conn = new SqlConnection(_connectionString))
        {
            var adapter = new SqlDataAdapter("SELECT * FROM Products", conn);
            adapter.Fill(ds);
        }
        return View(ds.Tables[0]);
    }

    // שינוי נתונים: פקודה שלא מחזירה שורות
    [HttpPost]
    [ValidateAntiForgeryToken]
    public IActionResult RaisePrice(int id)
    {
        using (var conn = new SqlConnection(_connectionString))
        {
            conn.Open();
            var cmd = new SqlCommand("UPDATE Products SET Price = Price + 1 WHERE Id = @id", conn);
            cmd.Parameters.AddWithValue("@id", id);
            cmd.ExecuteNonQuery();
        }
        return RedirectToAction("Disconnected");
    }
}''', 'csharp'),
             '<p>וה-View של הגישה המנותקת, ' + c('Views/OldWay/Disconnected.cshtml') + '. עוברים בלולאה על השורות של הטבלה:</p>',
             code('''@model System.Data.DataTable

<h1>מוצרים</h1>
<ul>
    @foreach (System.Data.DataRow row in Model.Rows)
    {
        <li>
            @row["Name"]: @row["Price"] ₪
            <form asp-action="RaisePrice" asp-route-id="@row["Id"]" method="post" class="d-inline">
                <button type="submit" class="btn btn-sm btn-outline-secondary">+1 ₪</button>
            </form>
        </li>
    }
</ul>''', 'cshtml'),
             table(['ADO.NET (ספר הלימוד)', 'Entity Framework (האתר שלנו)'], [
                 [c('new SqlConnection(...)') + ', ' + c('conn.Open()'), c('_context') + ' (פותח וסוגר לבד)'],
                 [c('ExecuteReader()') + ' + ' + c('while (reader.Read())'), c('.ToList()')],
                 [c('SqlDataAdapter') + ' + ' + c('Fill(ds)'), c('.ToList()') + ' (גם הוא מעתיק לזיכרון)'],
                 [c('ExecuteNonQuery()') + ' עם INSERT, UPDATE או DELETE', c('Add') + ', שינוי שדה, ' + c('Remove') + ' ואז ' + c('SaveChanges()')],
                 [c('reader["Name"]') + ' (טקסט, בלי בדיקה)', c('p.Name') + ' (Visual Studio בודק את השם)'],
                 ['פרמטרים צריך לזכור לבד', 'פרמטרים תמיד, לבד'],
             ]),
             '<div class="warning"><strong>⚠️ תמיד עם פרמטרים</strong> (' + c('@min') + ', ' + c('@id') + '), אף פעם לא בחיבור טקסטים. אחרת האתר פתוח ל-<a href="data-sql.html#injection">SQL Injection</a>.</div>',
         ]),
     ],
     ['LINQ = שאילתות ב-C#. Entity Framework מתרגם אותן ל-SQL.',
      c('Where') + ' = WHERE, ' + c('OrderBy') + ' = ORDER BY, ' + c('Select') + ' = אילו עמודות, ' + c('Take') + ' = TOP.',
      'ב-C#: ' + c('==') + ', ' + c('&&') + ', טקסט ב-' + c('"..."') + ', ואותיות גדולות וקטנות חשובות.',
      c('Find') + ' ו-' + c('FirstOrDefault') + ' מחזירים null כשאין תוצאה, ' + c('First') + ' זורק שגיאה.',
      c('Add') + ', שינוי שדה ו-' + c('Remove') + ' נשמרים רק ב-' + c('SaveChanges()') + '.',
      'בפרויקט: ' + c('_context') + ' במקום ' + c('db') + ', ו-' + c('await ... Async') + '.'],
     'ממשיכים לבנות את המסד בפרויקט: <a href="13-database.html">מדריך 13</a>.',
     howto=HOWTO_DATA, scripts=DATA_SCRIPTS)
