"""Focused regression tests; no network or production writes."""
import unittest
from refresh_board import add_source, norm, checked_note
from check_rosters import read_sheet, contract_review, membership_review, tracked_special_hold, mark_roster_status, report_roster_state, TRACKED_SPECIAL_REVIEW, roster_metadata

class Consensus(unittest.TestCase):
    def setUp(self):
        self.names=['JoJo Tugler']+[f'Prospect {chr(97+i//26)}{chr(97+i%26)}' for i in range(59)]
        self.rows=list(enumerate(self.names,1))
        self.board={norm(n):[n+' — PF',[61]*5] for n in self.names}
    def test_verified_alias_keeps_existing_player(self):
        self.rows[0]=(1,'Joseph Tugler')
        add_source(self.board,self.rows,'CBS',2)
        self.assertEqual(norm('Joseph Tugler'),norm('JoJo Tugler'))
        self.assertEqual(self.board[norm('JoJo Tugler')][1][2],1)
        self.assertEqual(len(self.board),60)
    def test_unknown_identity_does_not_change_board(self):
        self.rows[0]=(1,'Unverified New Player')
        with self.assertRaisesRegex(ValueError,'Unverified New Player'):
            add_source(self.board,self.rows,'CBS',2)
        self.assertTrue(all(row[1]==[61]*5 for row in self.board.values()))
    def test_duplicate_alias_rejected(self):
        self.rows[1]=(2,'Joseph Tugler')
        with self.assertRaisesRegex(ValueError,'duplicate prospect'):
            add_source(self.board,self.rows,'CBS',2)
        self.assertTrue(all(row[1]==[61]*5 for row in self.board.values()))
    def test_freshness_label_is_exact_and_requires_marker(self):
        from datetime import datetime
        html='<p id="consensusChecked">Old date</p>'
        self.assertIn('checked Dec 28, 2026 (ET)',checked_note(html,datetime(2026,12,28)))
        with self.assertRaisesRegex(ValueError,'freshness label'):
            checked_note('<p>Other data</p>',datetime(2026,12,28))
    def test_incomplete_rankings_rejected(self):
        with self.assertRaisesRegex(ValueError,'incomplete'):
            add_source(self.board,self.rows[:-1],'CBS',2)

class SalarySheet(unittest.TestCase):
    def sheet(self,salary='$3,000,000',name='Player, Test',status='Roster'):
        cells=[name,status,'','','','',salary,'P$4,000,000','RFA','','','']
        return ('2026-27 CAP HIT: $160,000,000 CAP ROOM: $4,961,000 LUXURY TAX ROOM: $10,000,000 '
                '1ST APRON ROOM: $15,000,000 2ND APRON ROOM: $20,000,000 HARD CAPPED : No'
                '<tr>'+''.join('<td>'+x+'</td>' for x in cells)+'</tr>')
    def test_verified_current_and_option(self):
        amounts,hard,players=read_sheet(self.sheet())
        self.assertEqual(players['testplayer'],['3000000','P4000000','RFA','','',''])
        self.assertEqual(hard,0)
        self.assertEqual(amounts[0]+amounts[1],164961000)
    def test_missing_salary_reports_name_and_status(self):
        with self.assertRaisesRegex(ValueError,r'Test Player \(Inactive List\): no current salary'):
            read_sheet(self.sheet('',status='Inactive List'))
    def test_unknown_contract_status_rejected(self):
        with self.assertRaisesRegex(ValueError,'unknown contract status'):
            read_sheet(self.sheet('unverified'))
    def test_confirmed_waiver_exception_is_specific(self):
        html=self.sheet('UFA',name='Peterson, Drew').replace('P$4,000,000','').replace('<td>RFA</td>','<td></td>')
        self.assertEqual(read_sheet(html,'CHI')[2],{})
        with self.assertRaisesRegex(ValueError,'no current salary'):
            read_sheet(html,'BOS')
        with self.assertRaisesRegex(ValueError,'no current salary'):
            read_sheet(self.sheet('UFA',name='Peterson, Drew'),'CHI')
    def test_wrong_season_rejected(self):
        with self.assertRaisesRegex(ValueError,'Wrong season'):
            read_sheet(self.sheet().replace('2026-27','2025-26'))

class ReviewDiagnostics(unittest.TestCase):
    def test_special_changes_all_reported_without_mutation(self):
        import copy
        years=['3000000','P4000000','RFA','','','']
        book=[['BOS','Test Player','G','5']+years,
              ['BOS','Second Player','F','9']+years,
              ['NYK','Plain Player','C','1']+years]
        current={'Test Player':('BOS','G','5'),'Second Player':('NYK','F','9'),'Plain Player':('NYK','C','1')}
        updated=['3000000','5000000','P6000000','UFA','','']
        sheets={'BOS':([],0,{'testplayer':updated}),
                'NYK':([],0,{'secondplayer':years,'plainplayer':updated})}
        before=copy.deepcopy((book,current,sheets))
        issues=contract_review(book,current,sheets,{'Test Player','Second Player'})
        self.assertEqual(len(issues),2)
        self.assertIn("saved BOS",issues[0])
        self.assertIn("5000000",issues[0])
        self.assertIn("source NYK",issues[1])
        self.assertEqual((book,current,sheets),before)
        self.assertEqual(contract_review(book,current,sheets,set()),[])
    def test_membership_reports_both_sides_and_duplicate_keys(self):
        self.assertIsNone(membership_review('BOS',['one'],{'one':[]}))
        msg=membership_review('BOS',['one','two'],{'one':[],'three':[]})
        self.assertIn("['two']",msg)
        self.assertIn("['three']",msg)
        self.assertIsNotNone(membership_review('BOS',['one','one'],{'one':[]}))

class TrackedReview(unittest.TestCase):
    def test_unknown_existing_jersey_is_not_a_data_error(self):
        self.assertEqual(roster_metadata('G','—'),('G',''))
        self.assertEqual(roster_metadata('G','0'),('G','0'))
        self.assertEqual(roster_metadata('F-C','00'),('F-C','00'))
        with self.assertRaises(ValueError):
            roster_metadata('G','100')
        with self.assertRaises(ValueError):
            roster_metadata('X','23')

    def issues(self):
        return [
            f'{name}: saved {old_team} {old_years!r}; source {new_team} {new_years!r}'
            for name,(old_team,old_years,new_team,new_years) in TRACKED_SPECIAL_REVIEW.items()
        ]
    def test_only_exact_known_discrepancies_are_temporary_holds(self):
        from datetime import date
        issues=self.issues()
        self.assertTrue(tracked_special_hold(issues,date(2026,12,30)))
        self.assertTrue(tracked_special_hold(issues[:1],date(2027,1,3)))
        self.assertFalse(tracked_special_hold(issues,date(2027,1,4)))
        self.assertFalse(tracked_special_hold(issues,date(2026,12,29)))
        self.assertFalse(tracked_special_hold([],date(2026,12,30)))
        self.assertFalse(tracked_special_hold(issues+[issues[0]],date(2026,12,30)))
        self.assertFalse(tracked_special_hold(issues+['New player change'],date(2026,12,30)))
        self.assertFalse(tracked_special_hold([issues[0].replace('60892857','60892858')],date(2026,12,30)))
        self.assertFalse(tracked_special_hold([issues[1].replace('source WAS','source BOS')],date(2026,12,30)))
    def test_hold_status_does_not_rewrite_player_data_and_is_idempotent(self):
        from datetime import date
        import re
        source='<p>Last verified contract snapshot</p><details><summary>Contract data · 2026–27</summary></details><script>const clubs={"GSW":1},book=[["GSW","Draymond Green","27678571"]];const existingCaps={GSW:1};</script>'
        held=mark_roster_status(source,date(2026,12,30),'held')
        self.assertIn('refresh on hold',held)
        self.assertIn('last verified payroll remains in use',held)
        self.assertEqual(re.sub(r'<p id="rosterDataStatus" role="status">.*?</p>','',held),source)
        self.assertEqual(held,mark_roster_status(held,date(2026,12,30),'held'))
        verified=mark_roster_status(held,date(2027,1,1),'verified')
        self.assertEqual(verified.count('id="rosterDataStatus"'),1)
        self.assertIn('refresh verified',verified)
        self.assertNotIn('refresh on hold',verified)
        with self.assertRaises(ValueError):
            mark_roster_status('<p>Unknown template</p>',date(2026,12,30),'held')
        with self.assertRaises(ValueError):
            mark_roster_status(held+held,date(2026,12,30),'held')
    def test_held_workflow_output_is_not_verified(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        from unittest.mock import patch
        with TemporaryDirectory() as tmp:
            output=Path(tmp)/'output'
            summary=Path(tmp)/'summary'
            with patch.dict('os.environ',{'GITHUB_OUTPUT':str(output),'GITHUB_STEP_SUMMARY':str(summary)}):
                report_roster_state('held')
            self.assertEqual(output.read_text(),'roster_status=held\n')
            self.assertIn('NOT REFRESHED',summary.read_text())
            self.assertNotIn('payroll: VERIFIED',summary.read_text())

if __name__=='__main__':
    unittest.main()

