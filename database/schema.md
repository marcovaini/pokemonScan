# Schema dati iniziale

## Card

- `id`
- `name`
- `set_id`
- `number`
- `supertype`
- `subtypes`
- `types`
- `hp`
- `stage`
- `evolves_from`
- `attacks`
- `abilities`
- `weaknesses`
- `resistances`
- `retreat_cost`
- `rules`
- `rarity`
- `national_pokedex_numbers`
- `images`
- `last_synced_at`

## MarketPrice

- `card_id`
- `source`
- `price_low`
- `price_market`
- `price_mid`
- `price_high`
- `currency`
- `updated_at`

## CollectionEntry

- `card_id`
- `quantity_owned`
- `condition`
- `foil`
- `notes`

## Deck

- `id`
- `name`
- `format`
- `created_at`
- `updated_at`

## DeckCard

- `deck_id`
- `card_id`
- `quantity`
- `role`
