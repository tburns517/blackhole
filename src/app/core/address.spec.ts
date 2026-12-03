import { parseAddress } from './address';

describe('parseAddress', () => {
  it('parses a Zillow home details URL', () => {
    expect(
      parseAddress(
        'https://www.zillow.com/homedetails/2127-Woodale-Ave-Ypsilanti-MI-48198/54812406_zpid/',
      ),
    ).toEqual({
      site: 'zillow',
      line: '2127 Woodale Ave Ypsilanti',
      state: 'MI',
      zip: '48198',
    });
  });

  it('parses a Realtor.com URL without swallowing the trailing MLS id', () => {
    expect(
      parseAddress(
        'https://www.realtor.com/realestateandhomes-detail/7412-Willow-Creek-Dr_Ypsilanti_MI_48197_M40176-32867',
      ),
    ).toEqual({
      site: 'realtor',
      line: '7412 Willow Creek Dr Ypsilanti',
      state: 'MI',
      zip: '48197',
    });
  });

  it('parses a lowercased Homes.com URL that carries no ZIP', () => {
    expect(
      parseAddress(
        'https://www.homes.com/property/10340-swan-lake-cir-ypsilanti-mi/bct062zqccmw8/',
      ),
    ).toEqual({
      site: 'homes',
      line: '10340 Swan Lake Cir Ypsilanti',
      state: 'MI',
      zip: null,
    });
  });

  it('parses a Redfin URL whose city and state live in earlier segments', () => {
    expect(
      parseAddress('https://www.redfin.com/MI/Ypsilanti/1553-Wismer-St-48198/home/60546638'),
    ).toEqual({
      site: 'redfin',
      line: '1553 Wismer St Ypsilanti',
      state: 'MI',
      zip: '48198',
    });
  });

  it('ignores non-listing pages on a supported site', () => {
    expect(parseAddress('https://www.zillow.com/homes/for_sale/Ypsilanti-MI/')).toBeNull();
    expect(parseAddress('https://www.redfin.com/city/9616/MI/Ypsilanti')).toBeNull();
  });

  it('ignores unsupported sites and malformed input', () => {
    expect(
      parseAddress('https://example.com/homedetails/2127-Woodale-Ave-Ypsilanti-MI-48198/'),
    ).toBeNull();
    expect(parseAddress('not-a-url')).toBeNull();
    expect(parseAddress(null)).toBeNull();
  });
});
