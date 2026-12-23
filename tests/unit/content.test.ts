import {describe, expect, it} from 'vitest';
import {catalogFixture as demo} from '../fixtures/catalog';
import {affiliateValid, normalize, price, snapshotSchema} from '../../src/utils/content';
describe('catalog', () => {
 it('normalizes Vietnamese text',()=>expect(normalize('Đầm Váy HOA')).toBe('dam vay hoa'));
 it('accepts demo and rejects duplicate codes',()=>{expect(snapshotSchema.safeParse(demo).success).toBe(true);expect(snapshotSchema.safeParse({...demo,products:[...demo.products,demo.products[0]]}).success).toBe(false)});
 it('checks marketplace domains',()=>{expect(affiliateValid('https://shopee.vn/item','shopee')).toBe(true);expect(affiliateValid('https://shopee.vn.evil.com/item','shopee')).toBe(false);expect(affiliateValid('http://shopee.vn/item','shopee')).toBe(false)});
 it('hides stale and missing prices',()=>{expect(price({...demo.products[0],priceUpdatedAt:'2000-01-01'},30)).toBe('');expect(price({...demo.products[0],referencePrice:null},30)).toBe('');expect(price(demo.products[0],30)).toBe('189.000đ')});
});
