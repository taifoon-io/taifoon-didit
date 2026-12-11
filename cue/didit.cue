// The shape of coord-lang/didit.json, the coord language's rows that src/ reads. The values come only from that file (scripts/vendor.mjs
// writes it); this schema refuses a copy that lost a field or changed its form.
//   cue vet -c cue/didit.cue coord-lang/didit.json
#Network: =~"^[a-z0-9]+:[A-Za-z0-9_]+$"

generated_from: string & !=""
seller: {venue: string & !="", name: string & !="", what: string & !=""}
wall: {class: =~"^[a-z_]+\\.[a-z_]+$", category_class: =~"^[a-z_]+\\.[a-z_]+$"}
networks: [#Network]: {key: string & !="", name: string & !="", family: "evm" | "solana" | "starknet"}
tokens: [#Network]: [...{symbol: string & !="", address: string & !="", decimals: int & >=0 & <=18}]
doors: [#Network]: {settled_by: string & !=""}
facilitators: [string]: {
	url:  =~"^https://"
	auth: "none" | "cdp-key"
	body: "standard" | "top-level"
	schemes: [#Network]: [...string]
	fee_payer?: [=~"^solana:"]: =~"^[1-9A-HJ-NP-Za-km-z]{32,44}$"
}
// every network with a door is named, and its settler is a payment service of the file
for n, d in doors {
	networks: (n): _
	facilitators: (d.settled_by): _
}
