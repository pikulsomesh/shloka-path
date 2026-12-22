import { fetchAll } from '../../app/lib/chapters'
import '../../app/lib/text'

// Tests look through whole texts, so the chapters that the app fetches one by one are all here from the start.
await fetchAll()
