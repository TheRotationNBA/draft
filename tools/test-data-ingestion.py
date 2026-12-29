"""Focused regression tests; no network or production writes."""
import unittest
from refresh_board import add_source, norm, checked_note
from check_rosters import read_sheet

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

if __name__=='__main__':
    unittest.main()
