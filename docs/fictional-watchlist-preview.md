# Fictional Berkeley Landlord Watchlist preview

**Status:** Implemented fictional product prototype
**Data:** Invented fixtures only
**Real-name publication:** Disabled
**Methodology version:** `demo-0.1`

## Purpose

The preview tests whether the New York City Public Advocate's Watchlist
information architecture can work for Berkeley before official-data Gate 0
passes. It makes the Watchlist the primary product entry point while preserving
the existing property report as the evidence and decision-support layer beneath
it.

The preview answers product questions that do not require real names:

- Can a reader understand the relationship between rank, landlord, building,
  and source evidence?
- Are the measurement window, unit normalization, and annual-edition model
  visible?
- Can the methodology explain what transfers from NYC and what Berkeley must
  decide?
- Can uncertain ownership and missing data be described without turning them
  into favorable evidence?
- Is the route from a ranking to tenant resources, corrections, and deeper
  property research clear?

## Routes

| Route                             | Purpose                                      |
| --------------------------------- | -------------------------------------------- |
| `/`                               | Watchlist-first fictional landing page       |
| `/watchlist`                      | Searchable fictional landlord ranking        |
| `/watchlist/landlord/:landlordId` | Fictional landlord and building detail       |
| `/watchlist/buildings`            | All fictional qualifying buildings           |
| `/watchlist/neighborhoods`        | Fictional neighborhood directory             |
| `/watchlist/neighborhoods/:id`    | Fictional neighborhood and building detail   |
| `/watchlist/map`                  | Schematic map and equivalent building list   |
| `/methodology/watchlist`          | Calculation shape and publication gates      |
| `/research-demo`                  | Preserved fictional property research report |
| `/corrections`                    | Existing correction workflow preview         |
| `/methodology/evidence-summary`   | Existing non-Watchlist evidence methodology  |

## Safety design

Every Watchlist route:

- displays the global fictional-preview banner;
- uses invented landlord labels and unmistakably invented addresses;
- describes metrics as demonstrations rather than official findings;
- states that Berkeley has not supplied or approved the required Housing Code
  data;
- avoids real names, APNs, addresses, and private-registry values;
- uses invented percentage positions rather than real coordinates on the
  schematic map;
- describes familiar neighborhood names as nonofficial area labels rather than
  parcel or legal boundaries;
- keeps possible relationships out of portfolio totals;
- distinguishes a ranking demonstration from a safety or legal conclusion; and
- links to a methodology that leaves Berkeley weights and thresholds undecided.

The current no-ranking ADR remains in force for real records. This preview does
not supersede it because all ranking inputs and outputs are fictional.

## NYC alignment

The preview mirrors the most important structural elements of the NYC model:

- a prominent annual edition;
- a ranked landlord table;
- qualifying-building counts;
- represented-unit context;
- average monthly open-finding context;
- landlord-to-building navigation;
- neighborhood summaries derived from the same building fixtures;
- a selectable schematic map with a complete keyboard-accessible list
  alternative;
- an explicit methodology;
- tenant action and property research paths; and
- a frozen-edition mental model.

Berkeley-specific decisions remain gated on actual field distributions and
review. The preview intentionally does not copy final NYC severity weights or
eligibility thresholds.

## Fixture boundary

All Watchlist fixtures live in
`apps/web/app/watchlist/fictional-watchlist-data.ts`. The module is deliberately
separate from:

- the private request 26-2160 working registry;
- application ingestion services;
- production database seeds; and
- source or approval manifests for real records.

No code path reads `data/private-intake/`.

## Validation

Automated tests cover:

- global fictional labeling and the real-data publication boundary;
- navigation among ranking, methodology, and property research;
- landlord-name and neighborhood filtering;
- an accessible ranked table and filters;
- complete one-to-one neighborhood coverage of every fictional building;
- bounded invented map positions, map filtering, marker selection, and an
  equivalent list control;
- neighborhood-to-building-to-landlord navigation;
- methodology language that leaves final weights undecided;
- landlord detail metrics and explicit non-claims; and
- preservation of the interactive property report at `/research-demo`.

The normal web lint, typecheck, test, accessibility/security, and production
build checks remain required before merge.
