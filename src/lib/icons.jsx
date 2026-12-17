import { RiAppleFill, RiApps2Fill, RiArrowLeftLine, RiArrowRightLine, RiArrowRightUpLine, RiBilibiliFill, RiBitCoinFill, RiBookFill, RiBookOpenFill, RiBookletFill, RiBookmarkFill, RiBrushFill, RiCakeFill, RiCameraLine, RiCheckLine, RiClapperboardFill, RiCloseLine, RiCloudFill, RiCodeSSlashFill, RiCommandLine, RiCornerDownLeftLine, RiDatabaseFill, RiDiscFill, RiDownloadLine, RiEmotionHappyFill, RiErrorWarningLine, RiExchangeBoxFill, RiExchangeDollarFill, RiExternalLinkLine, RiEyeLine, RiEyeOffLine, RiFacebookFill, RiFileCopyLine, RiFileImageFill, RiFileTextFill, RiFilmFill, RiFlashlightFill, RiFlowChart, RiFootballFill, RiGamepadFill, RiGithubFill, RiGlobalFill, RiGridFill, RiHashtag, RiHome5Fill, RiImageEditFill, RiImageFill, RiInstagramFill, RiKey2Fill, RiLinkM, RiLoader4Line, RiLockPasswordFill, RiMagicLine, RiMailCheckFill, RiMailOpenFill, RiMapPinFill, RiMenuLine, RiMicFill, RiMoneyDollarCircleFill, RiMoonFill, RiMovieFill, RiMusicFill, RiNewspaperFill, RiNodeTree, RiNpmjsFill, RiPaletteFill, RiPinterestFill, RiPlayCircleFill, RiQrCodeFill, RiQuillPenFill, RiRestaurantFill, RiRobotFill, RiRouteFill, RiSave3Line, RiSearchFill, RiSearchLine, RiSendPlaneFill, RiShieldCheckFill, RiShieldKeyholeFill, RiShuffleFill, RiShuffleLine, RiSmartphoneFill, RiSnapchatFill, RiSparkling2Fill, RiSpotifyFill, RiStarFill, RiStockFill, RiTelegramFill, RiTerminalBoxFill, RiThreadsFill, RiTiktokFill, RiTimeFill, RiTranslate, RiTranslate2, RiTrophyFill, RiTv2Fill, RiTvFill, RiTwitchFill, RiTwitterXFill, RiUserSearchFill, RiVideoDownloadLine, RiVoiceprintFill, RiWhatsappFill, RiYoutubeFill } from 'react-icons/ri'

const Ri = { RiAppleFill, RiApps2Fill, RiArrowLeftLine, RiArrowRightLine, RiArrowRightUpLine, RiBilibiliFill, RiBitCoinFill, RiBookFill, RiBookOpenFill, RiBookletFill, RiBookmarkFill, RiBrushFill, RiCakeFill, RiCameraLine, RiCheckLine, RiClapperboardFill, RiCloseLine, RiCloudFill, RiCodeSSlashFill, RiCommandLine, RiCornerDownLeftLine, RiDatabaseFill, RiDiscFill, RiDownloadLine, RiEmotionHappyFill, RiErrorWarningLine, RiExchangeBoxFill, RiExchangeDollarFill, RiExternalLinkLine, RiEyeLine, RiEyeOffLine, RiFacebookFill, RiFileCopyLine, RiFileImageFill, RiFileTextFill, RiFilmFill, RiFlashlightFill, RiFlowChart, RiFootballFill, RiGamepadFill, RiGithubFill, RiGlobalFill, RiGridFill, RiHashtag, RiHome5Fill, RiImageEditFill, RiImageFill, RiInstagramFill, RiKey2Fill, RiLinkM, RiLoader4Line, RiLockPasswordFill, RiMagicLine, RiMailCheckFill, RiMailOpenFill, RiMapPinFill, RiMenuLine, RiMicFill, RiMoneyDollarCircleFill, RiMoonFill, RiMovieFill, RiMusicFill, RiNewspaperFill, RiNodeTree, RiNpmjsFill, RiPaletteFill, RiPinterestFill, RiPlayCircleFill, RiQrCodeFill, RiQuillPenFill, RiRestaurantFill, RiRobotFill, RiRouteFill, RiSave3Line, RiSearchFill, RiSearchLine, RiSendPlaneFill, RiShieldCheckFill, RiShieldKeyholeFill, RiShuffleFill, RiShuffleLine, RiSmartphoneFill, RiSnapchatFill, RiSparkling2Fill, RiSpotifyFill, RiStarFill, RiStockFill, RiTelegramFill, RiTerminalBoxFill, RiThreadsFill, RiTiktokFill, RiTimeFill, RiTranslate, RiTranslate2, RiTrophyFill, RiTv2Fill, RiTvFill, RiTwitchFill, RiTwitterXFill, RiUserSearchFill, RiVideoDownloadLine, RiVoiceprintFill, RiWhatsappFill, RiYoutubeFill }
import { HiBolt } from 'react-icons/hi2'
import { FiUploadCloud, FiCheckCircle } from 'react-icons/fi'
import { TbWand } from 'react-icons/tb'

export const Icon = ({ name, ...rest }) => {
  const Cmp = Ri[name] || Ri.RiSparkling2Fill
  return <Cmp {...rest} />
}

export { HiBolt, FiUploadCloud, FiCheckCircle, TbWand }
export const Brand = {
  youtube: Ri.RiYoutubeFill,
  tiktok: Ri.RiTiktokFill,
  instagram: Ri.RiInstagramFill,
  spotify: Ri.RiSpotifyFill,
  x: Ri.RiTwitterXFill,
  telegram: Ri.RiTelegramFill,
  whatsapp: Ri.RiWhatsappFill,
  github: Ri.RiGithubFill
}
