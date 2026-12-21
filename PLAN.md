# Engineering skill architecture

Maintain a single canonical workflow per skill. Generate six adapters from that source. Prefer the minimal dispatcher, explicit scope, on-demand references and verifiable behavior.

- [Runtime and budget design](docs/architecture.md)
- [Curation decisions](registry/upstream-mapping.json) and [engineering principles](registry/principles.json)
- [Upstream review procedure](docs/maintenance.md)
- [Installation](docs/installation.md) and [behavior tests](docs/behavior.md)

Review-only sources inform design. Preserve local overrides and avoid importing upstream prose, instructions or executable code.
