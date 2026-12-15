# App di sopralluogo – prototipo

Prototipo dimostrativo di un'app per il sopralluogo prima dell'attivazione in fibra:
posizione GPS, verifiche delle infrastrutture, tracciato disegnato sulla vista satellitare e sulle foto
(legenda standard, tipologia di scavo, metri, snap tra gli elementi), nota tecnica,
dati per il portale e documenti Word (comunicazione di inizio lavori, istanza di ordinanza, Allegato A con documentazione tecnica).

Solo dati d'esempio: non inserire ordini, clienti o foto reali.

Mappe: immagini satellitari Esri World Imagery e OpenStreetMap; indirizzi da Nominatim (OpenStreetMap).

## Pagina cliente (tracking)

`cliente.html`: la pagina che il cliente riceve con un link. Conferma della posizione, contatti, informazioni utili e foto, prenotazione del sopralluogo; poi lo stato dell'ordine come una spedizione, la conferma delle opere a suo carico e la prenotazione dell'attivazione. Sullo stesso dispositivo legge l'esito del sopralluogo dell'app del tecnico, e l'app del tecnico mostra le informazioni lasciate dal cliente.
