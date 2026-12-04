import { deliverFile } from './deliverFile';
import { captureDownloads, stubShare } from './testDelivery';

const deliver = () => deliverFile('a.json', '{}', 'application/json');

describe('deliverFile', () => {
  const downloads = captureDownloads();

  it('télécharge quand le partage n’existe pas', async () => {
    expect(await deliver()).toBe('telecharge');
    expect(downloads.names()).toEqual(['a.json']);
  });

  it('partage le fichier quand le navigateur l’accepte', async () => {
    const share = stubShare(() => Promise.resolve());
    expect(await deliver()).toBe('partage');
    expect(share).toHaveBeenCalledOnce();
    expect(downloads.names()).toEqual([]);
  });

  it('télécharge si le partage est refusé', async () => {
    stubShare(() => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')));
    expect(await deliver()).toBe('telecharge');
    expect(downloads.names()).toEqual(['a.json']);
  });

  it('ne télécharge rien si l’utilisateur annule le partage', async () => {
    stubShare(() => Promise.reject(new DOMException('Annulé', 'AbortError')));
    expect(await deliver()).toBe('annule');
    expect(downloads.names()).toEqual([]);
  });
});
