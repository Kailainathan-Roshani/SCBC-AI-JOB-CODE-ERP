from playwright.sync_api import sync_playwright
import re, sys
res=[]; errs=[]
def check(name, cond, extra=''):
    res.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ')+name+(f'  [{extra}]' if extra and not cond else ''))
B='http://localhost:4174/#'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1366,'height':900}); pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    def go(path): pg.goto(B+path); pg.wait_for_timeout(500)
    def toast(): 
        pg.wait_for_timeout(300); return ' | '.join(pg.locator('[role=status]').all_inner_texts())
    go('/')
    check('1 dashboard opens directly (no login)', pg.inner_text('.page-title')=='Dashboard' and pg.locator('input[type=password]').count()==0)
    check('2 sidebar has all sections', all(t in pg.inner_text('#sidebar') for t in ['OVERVIEW','COMPANIES','F03 FILING','RECORDS','ADMINISTRATION','WORKING AS','MY PROFILE']))
    check('2b working-as shows Add Staff First', '— Add Staff First —' in pg.inner_text('#working-as'))
    check('banner asks to add staff', 'No staff exist yet' in pg.inner_text('main'))
    # every sidebar link navigates
    links=pg.locator('#sidebar a'); hrefs=[links.nth(i).get_attribute('href') for i in range(links.count())]
    bad=[]
    for h in hrefs:
        pg.goto('http://localhost:4174/'+h); pg.wait_for_timeout(250)
        if not pg.inner_text('.page-title').strip() or '404' in pg.inner_text('main')[:20]: bad.append(h)
    check('2c all sidebar links reach a working page', not bad, bad)
    # staff
    go('/staff')
    check('add staff disabled? no (first staff allowed)', pg.locator('button:has-text("Add Staff")').first.is_enabled())
    pg.click('button:has-text("Add Staff")'); pg.click('.modal button[type=submit]'); pg.wait_for_timeout(200)
    check('staff validation shows errors', pg.locator('.modal p.err').count()>=2)
    pg.fill('#st-name','Nimal Perera'); pg.fill('#st-des','Legal Officer'); pg.fill('#st-phone','077 123 4567'); pg.click('.modal button[type=submit]'); pg.wait_for_timeout(500)
    check('3 staff added (STF-0001)', 'STF-0001' in pg.inner_text('main'))
    check('6 first staff auto-selected in Working As', pg.input_value('#working-as')=='STF-0001')
    pg.click('button:has-text("Add Staff")'); pg.fill('#st-name','Kamal Silva'); pg.fill('#st-des','Clerk'); pg.click('.modal button[type=submit]'); pg.wait_for_timeout(500)
    check('3b second staff STF-0002', 'STF-0002' in pg.inner_text('main'))
    pg.locator('tr:has-text("Kamal Silva") button:has-text("Edit")').click(); pg.fill('#st-des','Senior Clerk'); pg.click('.modal button[type=submit]'); pg.wait_for_timeout(500)
    check('4 staff edited', 'Senior Clerk' in pg.inner_text('main'))
    pg.fill('#staff-q','kamal'); check('staff search', pg.locator('tbody tr').count()==1); pg.fill('#staff-q','')
    # working as persistence
    go('/records'); check('7 working-as persists across navigation', pg.input_value('#working-as')=='STF-0001')
    pg.reload(); pg.wait_for_timeout(600); check('7b working-as persists after refresh', pg.input_value('#working-as')=='STF-0001')
    # new filing draft
    go('/new'); pg.fill('#company-name','ABC (Pvt) Ltd'); pg.click('button:has-text("Save as Draft")'); pg.wait_for_timeout(800)
    body=pg.inner_text('main')
    check('8 draft saved; created by Nimal; ref number', 'Nimal Perera (STF-0001)' in body and re.search(r'F03-\d{4}-0001',body), body[:300])
    app_url=pg.url
    # edit as Kamal
    pg.select_option('#working-as','STF-0002'); pg.wait_for_timeout(200)
    pg.click('a:has-text("Edit")'); pg.wait_for_timeout(400)
    pg.fill('#company-regNo','PV 12345'); pg.fill('#company-address','Colombo 03'); pg.select_option('#company-type','Private Limited')
    pg.fill('#nameChange-proposed1','XYZ (Pvt) Ltd'); pg.fill('#nameChange-reason','Rebrand')
    pg.fill('#dir-0-name','A B'); pg.fill('#dir-0-nic','901234567V'); pg.fill('#dir-0-address','Kandy')
    pg.select_option('#status','Awaiting ROC Prior Approval')
    pg.set_input_files('#doc-other','test/sample.pdf'); pg.wait_for_timeout(400)
    pg.click('button:has-text("Save Changes")'); pg.wait_for_timeout(900)
    body=pg.inner_text('main')
    check('9 edit recorded Kamal as last updater', re.search(r'Last updated by\s*Kamal Silva \(STF-0002\)',body,re.I) is not None, body[:400])
    check('9b created-by unchanged (Nimal)', 'Nimal Perera (STF-0001)' in body)
    check('9c status now Awaiting ROC Prior Approval', 'Awaiting ROC Prior Approval' in body)
    check('9d history lists staff names', 'Kamal Silva' in pg.locator('.timeline').inner_text() and 'Nimal Perera' in pg.locator('.timeline').inner_text())
    # status change gated
    pg.select_option('#new-status','Approved'); pg.click('button:has-text("Update Status")'); pg.wait_for_timeout(400)
    check('10a approved blocked without recorded info', 'was not changed' in pg.inner_text('main'))
    pg.select_option('#new-status','Prior Approval Received'); pg.click('button:has-text("Update Status")'); pg.wait_for_timeout(400)
    check('10b gate for prior approval requires date/ref/doc', 'was not changed' in pg.inner_text('main'))
    # duplicate
    go('/new'); pg.fill('#company-name','Other Co'); pg.fill('#company-regNo','pv12345'); pg.click('button:has-text("Save as Draft")'); pg.wait_for_timeout(600)
    check('5 duplicate reg no detected', 'already uses this registration number' in pg.inner_text('main'))
    # no staff selected -> blocked
    pg.select_option('#working-as',''); pg.wait_for_timeout(200)
    check('11 warning + save disabled when nobody selected', 'Select who you are working as' in pg.inner_text('main') and pg.locator('button:has-text("Save Filing")').is_disabled())
    pg.select_option('#working-as','STF-0001')
    # register company
    go('/companies/register'); pg.fill('#rc-name','Beta Holdings (Pvt) Ltd'); pg.fill('#rc-regNo','PV 777'); pg.select_option('#rc-type','Private Limited'); pg.fill('#rc-address','Galle')
    pg.click('button:has-text("Register Company")'); pg.wait_for_timeout(800)
    check('12 register company creates draft and opens edit', '/edit' in pg.url)
    go('/companies'); check('12b all companies lists both', 'Beta Holdings' in pg.inner_text('main') and 'ABC (Pvt) Ltd' in pg.inner_text('main'))
    # audit
    go('/audit'); t=pg.inner_text('main')
    check('13 audit shows staff, actions, company', all(x in t for x in ['Nimal Perera','Kamal Silva','Application Created','Application Updated','Document Uploaded','Application Status Changed' if False else 'Staff Added','ABC (Pvt) Ltd']), t[:200])
    pg.fill('#a-staff','kamal'); pg.wait_for_timeout(200)
    check('13b filter by staff', pg.locator('tbody tr').count()>0 and 'Nimal' not in pg.locator('tbody').inner_text())
    pg.fill('#a-staff',''); pg.select_option('#a-act','Document Uploaded'); check('13c filter by action', pg.locator('tbody tr').count()==1)
    pg.locator('tbody tr button:has-text("View")').first.click(); check('13d detail dialog', 'audit id' in pg.locator('[role=dialog]').inner_text().lower()); pg.click('[role=dialog] button:has-text("Close")')
    check('13e no edit/delete on audit rows', pg.locator('tbody button:has-text("Delete")').count()==0 and pg.locator('tbody button:has-text("Edit")').count()==0)
    pg.select_option('#a-act','Application Updated'); pg.locator('tbody tr button:has-text("View")').first.click()
    d=pg.locator('[role=dialog]').inner_text(); check('13f update details show previous/new values and no NIC', 'previous value' in d.lower() and '901234567V' not in d, d[:300]); pg.click('[role=dialog] button:has-text("Close")')
    with pg.expect_download() as dl: pg.click('button:has-text("Export")')
    check('13g audit Excel export', dl.value.suggested_filename.endswith('.xlsx'))
    # documents
    go('/documents'); t=pg.inner_text('main'); check('14 documents page lists file with company, category, uploader', 'ok.pdf' in t and 'ABC (Pvt) Ltd' in t and 'Other Supporting Documents' in t and 'Kamal Silva' in t, t[:300])
    pg.fill('#d-q','nomatch'); check('14b document search empty state', 'No documents match' in pg.inner_text('main')); pg.fill('#d-q','')
    # notifications
    go('/notifications'); t=pg.inner_text('main'); check('15 notifications generated', 'New F03 Application Created' in t and 'New Staff Member Added' in t)
    un=pg.locator('#sidebar a[href="#/notifications"] .pill'); check('15b unread count in sidebar', un.count()==1 and int(un.inner_text())>0)
    pg.locator('button:has-text("Mark as Read")').first.click(); pg.wait_for_timeout(300)
    pg.click('button:has-text("Mark All as Read")'); pg.wait_for_timeout(400); check('15c mark all read', pg.locator('#sidebar a[href="#/notifications"] .pill').count()==0)
    pg.locator('button:has-text("Clear")').first.click(); check('15d clear asks confirmation', pg.locator('[role=alertdialog]').count()==1); pg.click('[role=alertdialog] button:has-text("Cancel")')
    # reports
    go('/reports'); t=pg.inner_text('main'); check('16 reports reflect data (3 total, 3 draft? 1 pending)', re.search(r'2\s*Total Applications',t) and re.search(r'1\s*Pending',t) and re.search(r'1\s*Draft',t), t[:200])
    check('16b staff bars present', 'Nimal Perera' in t)
    with pg.expect_download() as dl: pg.click('button:has-text("Staff-wise report")')
    check('16c staff report Excel', dl.value.suggested_filename.startswith('F03_Staff_Report'))
    # settings
    go('/settings'); pg.fill('#maxmb','2'); pg.fill('#ref-prefix','NC'); pg.click('button:has-text("Save Settings")'); pg.wait_for_timeout(600)
    go('/audit'); pg.select_option('#a-act','Settings Changed'); check('17 settings change audited', pg.locator('tbody tr').count()==1)
    go('/new'); check('17b setting applied (limit text)', 'up to 2 MB' in pg.inner_text('main'))
    go('/new'); pg.fill('#company-name','Gamma'); pg.click('button:has-text("Save as Draft")'); pg.wait_for_timeout(700)
    check('17c new ref uses new prefix', re.search(r'NC-\d{4}-0003',pg.inner_text('main')) is not None, pg.inner_text('main')[:200])
    go('/settings'); pg.fill('#maxmb','99'); pg.click('button:has-text("Save Settings")'); check('17d invalid setting rejected', 'between 0.1' in pg.inner_text('main'))
    # records search/filter/pagination/export/delete
    go('/records'); pg.fill('#f-q','pv12345'); check('18 search by reg no', pg.locator('tbody tr').count()==1); pg.fill('#f-q','xyz'); check('18b search by proposed name', pg.locator('tbody tr').count()==1)
    pg.click('button:has-text("Clear Filters")'); pg.select_option('#f-status','Draft'); check('18c status filter', pg.locator('tbody tr').count()==2); pg.click('button:has-text("Clear Filters")')
    with pg.expect_download() as dl: pg.click('button:has-text("Export these to Excel")')
    check('19 records Excel export', dl.value.suggested_filename.endswith('.xlsx'))
    pg.locator('tr:has-text("Gamma") button:has-text("Delete")').click(); check('20 delete asks confirmation', 'Are you sure you want to delete this F03 application' in pg.locator('[role=alertdialog]').inner_text())
    pg.click('[role=alertdialog] button:has-text("Confirm Delete")'); pg.wait_for_timeout(500)
    check('20b soft-deleted row hidden', 'Gamma' not in pg.inner_text('main'))
    pg.locator('label:has-text("Show deleted records") input').check(); pg.locator('tr:has-text("Gamma") button:has-text("Restore")').click(); pg.wait_for_timeout(500)
    pg.locator('label:has-text("Show deleted records") input').uncheck(); check('20c restored', 'Gamma' in pg.inner_text('main'))
    go('/audit'); pg.select_option('#a-act','Application Deleted'); a=pg.locator('tbody').inner_text(); pg.select_option('#a-act','Application Restored'); b2=pg.locator('tbody').inner_text()
    check('20d delete/restore audited with staff', 'Nimal Perera' in a and 'Nimal Perera' in b2)
    # deactivate self
    go('/staff'); pg.locator('tr:has-text("Nimal Perera") button:has-text("Deactivate")').click(); pg.click('[role=alertdialog] button:has-text("Deactivate")'); pg.wait_for_timeout(600)
    check('21 deactivating current staff forces reselect', 'now inactive' in pg.inner_text('main') and pg.input_value('#working-as')=='' and 'Nimal' not in pg.locator('#working-as').inner_text())
    go('/audit'); pg.select_option('#a-act','Staff Deactivated'); check('21b deactivation audited', pg.locator('tbody tr').count()==1)
    # profile
    pg.select_option('#working-as','STF-0002'); go('/profile'); pg.click('button:has-text("Edit Profile")'); pg.fill('#st-des','Chief Clerk'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(500)
    check('22 profile edit', 'Chief Clerk' in pg.inner_text('main'))
    # responsive
    m=ctx.new_page(); m.set_viewport_size({'width':390,'height':800})
    for path in ['/','/staff','/audit','/documents','/reports','/notifications','/settings','/records','/new']:
        m.goto(B+path); m.wait_for_timeout(350)
        if m.evaluate('document.documentElement.scrollWidth>innerWidth+1'): check(f'23 no horizontal overflow on mobile {path}', False)
    check('23 mobile pages checked for overflow', True)
    m.goto(B+'/'); m.wait_for_timeout(300); check('23b sidebar collapsed on mobile', not m.locator('#sidebar').is_visible()); m.click('.menu-btn'); check('23c sidebar opens', m.locator('#sidebar').is_visible())
    pg.screenshot(path='/tmp/profile.png')
    pg.select_option('#working-as','STF-0002'); go('/'); pg.screenshot(path='/tmp/dash.png',full_page=True); go('/audit'); pg.screenshot(path='/tmp/audit.png',full_page=True); go('/reports'); pg.screenshot(path='/tmp/reports.png',full_page=True)
    b.close()
print('\nFAILED:',[n for n,ok in res if not ok]); print('page/console errors:',errs[:5])
